import { useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import clsx from "clsx";
import { botaoEntrar } from "../../shared/estilos";

// imagem de fundo do lado esquerdo (paisagem de viagem)
const imagemFundo =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80";

const cartao = "flex w-full max-w-92 flex-col gap-4";
const rotulo = "flex flex-col gap-1.5 text-[0.85rem] font-semibold text-white";
const classeErro = "text-[0.85rem] text-[#ff8a6b]";

function classeCampo({ codigo = false }: { codigo?: boolean } = {}) {
  return clsx(
    "rounded-md border border-white/20 bg-black/20 px-3 py-3 font-normal text-white",
    "placeholder:text-white/40 focus:border-transparent focus:outline-2 focus:outline-destaque",
    codigo ? "text-center text-[1.3rem] tracking-[0.4em]" : "text-[0.95rem]",
  );
}

function Obrigatorio() {
  return <span className="text-[#ff5a5a]"> *</span>;
}

// layout: imagem grande à esquerda e o painel do formulário à direita
function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full w-full">
      <div
        className="relative hidden flex-1 bg-sidebar bg-cover bg-center md:block"
        style={{ backgroundImage: `url(${imagemFundo})` }}
      >
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-black/30" />
        <div className="absolute inset-0 grid place-items-center p-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="text-6xl font-bold tracking-tight text-white drop-shadow-lg lg:text-7xl">
              TourGuide
            </span>
            <div className="rounded-lg bg-black/40 px-10 py-5 backdrop-blur-sm">
              <p className="text-xl text-white">Planeje sua próxima viagem</p>
              <p className="mt-1 text-sm text-texto-suave">
                Roteiros, mapas e destinos em um só lugar
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col justify-center bg-sidebar px-8 py-12 md:w-120 md:shrink-0 md:px-12">
        {children}
      </div>
    </div>
  );
}

export default function Login() {
  const logado = useAuthStore((estado) => estado.logado);
  const entrar = useAuthStore((estado) => estado.entrar);
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { de?: string } | null)?.de ?? "/";
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  // quando o usuário tem A2F, depois da senha certa o login pede o código
  const [etapa, setEtapa] = useState<"credenciais" | "a2f">("credenciais");
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: usuario, password: senha }),
      });
      if (resposta.ok) {
        // o token chega no cookie HttpOnly (Set-Cookie); o corpo só diz se falta o A2F
        const { a2f } = await resposta.json();
        if (a2f) {
          setEtapa("a2f");
          return;
        }
        entrar();
        navigate(destino, { replace: true });
      } else {
        setErro("Usuário ou senha inválidos.");
      }
    } catch {
      setErro("Não foi possível conectar ao servidor.");
    } finally {
      setEnviando(false);
    }
  }

  async function verificarCodigo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch("/api/auth/login/verificar-a2f", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: usuario, codigo: codigo.trim() }),
      });
      if (resposta.ok) {
        // código certo: o servidor devolve o token no cookie HttpOnly
        entrar(true);
        navigate(destino, { replace: true });
      } else {
        setErro("Código inválido ou expirado.");
      }
    } catch {
      setErro("Não foi possível conectar ao servidor.");
    } finally {
      setEnviando(false);
    }
  }

  function voltarParaCredenciais() {
    setEtapa("credenciais");
    setCodigo("");
    setSenha("");
    setErro("");
  }

  if (logado) {
    return <Navigate to={destino} replace />;
  }

  if (etapa === "a2f") {
    return (
      <Layout>
        <form className={cartao} onSubmit={verificarCodigo}>
          <div className="mb-4">
            <h1 className="text-[2.2rem] font-light text-white">Verificação</h1>
            <p className="mt-1 text-base tracking-wide text-texto-suave">
              Digite o código de verificação em duas etapas.
            </p>
          </div>

          <label className={rotulo}>
            Código
            <input
              className={classeCampo({ codigo: true })}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
            />
          </label>

          {erro && <p className={classeErro}>{erro}</p>}

          <button
            className={botaoEntrar}
            type="submit"
            disabled={enviando || !codigo.trim()}
          >
            {enviando ? "Verificando..." : "Verificar"}
          </button>

          <button
            className="cursor-pointer p-1 text-[0.85rem] text-texto-suave underline hover:text-white"
            type="button"
            onClick={voltarParaCredenciais}
            disabled={enviando}
          >
            Voltar
          </button>
        </form>
      </Layout>
    );
  }

  return (
    <Layout>
      <form className={cartao} onSubmit={enviar}>
        <div className="mb-4">
          <h1 className="text-[2.2rem] font-light text-white">Entrar na conta</h1>
          <p className="mt-1 text-base tracking-wide text-texto-suave">
            Entre na sua conta e continue planejando suas viagens.
          </p>
        </div>

        <label className={rotulo}>
          <span>
            Usuário
            <Obrigatorio />
          </span>
          <input
            className={classeCampo()}
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>

        <label className={rotulo}>
          <span>
            Senha
            <Obrigatorio />
          </span>
          <input
            className={classeCampo()}
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
          />
        </label>

        {erro && <p className={classeErro}>{erro}</p>}

        <button className={clsx(botaoEntrar, "mt-4 uppercase")} type="submit" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar ›"}
        </button>
      </form>
    </Layout>
  );
}
