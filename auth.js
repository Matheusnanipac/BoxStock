const express = require("express");
const session = require("express-session");
const crypto = require("crypto");

function gerarHash(senha, sal = crypto.randomBytes(16).toString("hex")) {
  return sal + ":" + crypto.scryptSync(senha, sal, 64).toString("hex");
}

function conferirSenha(senha, salvo) {
  if (!salvo || !salvo.includes(":")) return false;
  const [sal] = salvo.split(":");
  const calculado = gerarHash(senha, sal);
  const a = Buffer.from(salvo);
  const b = Buffer.from(calculado);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function proteger(app, db) {
  app.use(
    session({
      secret:
        process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
      resave: false,
      saveUninitialized: false,
      cookie: { sameSite: "strict", maxAge: 8 * 60 * 60 * 1000 },
    }),
  );

  app.get("/login", (req, res) => {
    const erroHtml = req.query.erro
      ? `<div class="erro">Usuário ou senha incorretos.</div>`
      : "";

    res.send(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Login - Autopeças</title>
    <style>
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
        background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
        padding: 20px;
      }
      .card {
        width: 100%;
        max-width: 380px;
        background: #ffffff;
        border-radius: 12px;
        padding: 36px 28px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.35);
      }
      .logo {
        text-align: center;
        margin-bottom: 24px;
      }
      .logo h1 {
        margin: 0;
        font-size: 24px;
        color: #1f2937;
      }
      .logo p {
        margin: 6px 0 0;
        font-size: 14px;
        color: #6b7280;
      }
      form {
        display: grid;
        gap: 14px;
      }
      .campo {
        display: grid;
        gap: 6px;
      }
      label {
        font-size: 13px;
        font-weight: bold;
        color: #374151;
      }
      input {
        width: 100%;
        padding: 12px;
        border: 1px solid #d1d5db;
        border-radius: 8px;
        font-size: 14px;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      input:focus {
        outline: none;
        border-color: #2563eb;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
      }
      button {
        margin-top: 6px;
        padding: 12px;
        border: 0;
        border-radius: 8px;
        background: #2563eb;
        color: #ffffff;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
        transition: background 0.2s;
      }
      button:hover {
        background: #1d4ed8;
      }
      .erro {
        margin-bottom: 14px;
        padding: 10px 12px;
        border-radius: 8px;
        background: #fee2e2;
        color: #991b1b;
        font-size: 13px;
        text-align: center;
        border: 1px solid #fecaca;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="logo">
        <h1>BoxStock</h1>
        <p>Acesse o gerenciamento de estoque</p>
      </div>
      ${erroHtml}
      <form method="post" action="/login">
        <div class="campo">
          <label for="usuario">Usuário</label>
          <input
            id="usuario"
            name="usuario"
            placeholder="Digite seu usuário"
            required
            autofocus
          />
        </div>
        <div class="campo">
          <label for="senha">Senha</label>
          <input
            id="senha"
            name="senha"
            type="password"
            placeholder="Digite sua senha"
            required
          />
        </div>
        <button type="submit">Entrar</button>
      </form>
    </main>
  </body>
</html>`);
  });

  app.post(
    "/login",
    express.urlencoded({ extended: false }),
    async (req, res) => {
      const { usuario = "", senha = "" } = req.body;
      const [linhas] = await db.query(
        "SELECT * FROM usuarios WHERE usuario = ?",
        [usuario.trim()],
      );
      const user = linhas[0];
      if (!user || !conferirSenha(senha, user.senha)) {
        return res.redirect("/login?erro=1");
      }
      req.session.regenerate(() => {
        req.session.usuarioId = user.id;
        req.session.usuario = user.usuario;
        res.redirect("/");
      });
    },
  );

  app.get("/logout", (req, res) => {
    req.session.destroy(() => res.redirect("/login"));
  });

  app.use((req, res, next) => {
    if (req.session.usuarioId) return next();
    if (req.path.startsWith("/api/")) {
      return res.status(401).json({ erro: "Não autenticado." });
    }
    res.redirect("/login");
  });
}

module.exports = { proteger, gerarHash };
