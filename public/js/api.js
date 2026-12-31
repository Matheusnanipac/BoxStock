const el = (id) => document.getElementById(id);

const estado = {
  pecas: [],
  marcas: [],
  funcionarios: [],
};

async function safeJson(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    console.error("Falha em", url, e);
    return null;
  }
}

async function carregarUsuario() {
  const data = await safeJson("/api/eu");
  if (!data) return;
  el("usuarioLogado").textContent = data.usuario
    ? `Logado como: ${data.usuario}`
    : "";
}

function criarLinhaResumo(rotulo, valor) {
  const div = document.createElement("div");
  div.append(rotulo + ": ");
  const strong = document.createElement("strong");
  strong.textContent = valor;
  div.append(strong);
  return div;
}

function abrir(tela) {
  document
    .querySelectorAll("main > section")
    .forEach((s) => (s.hidden = s.id !== tela));
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("ativo", b.dataset.tela === tela));
  el("aviso").textContent = "";

  if (tela === "estoque") carregarPecas();
  else if (tela === "telaEntradas") carregarEntradasTela();
  else if (tela === "telaSaidas") carregarSaidasTela();
  else if (tela === "telaMarcas" || tela === "nova") carregarMarcas();
  else if (tela === "telaFuncionarios") carregarFuncionarios();
}
