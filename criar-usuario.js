const db = require("./db");
const { gerarHash } = require("./auth");

async function criar() {
  const [usuario, senha] = process.argv.slice(2);
  if (!usuario || !senha) {
    console.log("Use: node criar-usuario.js usuario senha");
  } else {
    await db.query("INSERT INTO usuarios (usuario, senha) VALUES (?, ?)", [
      usuario,
      gerarHash(senha),
    ]);
    console.log("Usuário criado!");
  }
  await db.end();
}

criar();
