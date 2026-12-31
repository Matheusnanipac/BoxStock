document
  .querySelectorAll("nav button")
  .forEach((b) => (b.onclick = () => abrir(b.dataset.tela)));

el("cancelarEdicao").onclick = () => el("modalEditar").close();
el("cancelarEdicaoMarca").onclick = () => el("modalEditarMarca").close();
el("cancelarEdicaoFunc").onclick = () => el("modalEditarFuncionario").close();

el("formEditarPeca").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const id = form.id.value;
  const dados = new FormData(form);
  dados.delete("id");

  const r = await fetch(`/pecas/${id}`, { method: "PUT", body: dados });
  el("aviso").textContent = await r.text();
  if (r.ok) {
    el("modalEditar").close();
    await carregarPecas();
  }
};

el("formEditarMarca").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const id = form.id.value;
  const r = await fetch(`/marcas/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome: form.nome.value.trim() }),
  });
  el("aviso").textContent = await r.text();
  if (r.ok) {
    el("modalEditarMarca").close();
    await carregarMarcas();
  }
};

el("formEditarFuncionario").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const id = form.id.value;
  const r = await fetch(`/api/funcionarios/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      usuario: form.usuario.value.trim(),
      senha: form.senha.value,
    }),
  });
  const data = await r.json().catch(() => ({}));
  el("aviso").textContent = data.mensagem || data.erro || "Erro ao atualizar.";
  if (r.ok) {
    el("modalEditarFuncionario").close();
    await carregarFuncionarios();
    await carregarUsuario();
  }
};

el("btnModoExistente").onclick = () => setModoEntrada("existente");
el("btnModoNovo").onclick = () => setModoEntrada("novo");
el("buscaEntrada").oninput = () => preencherSelectPecasEntrada(true);
el("buscaEntrada").onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    preencherSelectPecasEntrada(true);
    if (el("selectPecasEntrada").value) el("qtdEntrada").focus();
  }
};
el("selectPecasEntrada").onchange = atualizarInfoSaldoEntrada;
el("qtdEntrada").oninput = atualizarInfoSaldoEntrada;
el("custoEntrada").oninput = atualizarInfoSaldoEntrada;

el("formEntrada").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const r = await fetch("/api/entradas", {
    method: "POST",
    body: new FormData(form),
  });
  const data = await r.json().catch(() => ({}));
  el("aviso").textContent =
    data.mensagem || data.erro || "Erro ao registrar entrada.";
  if (r.ok) {
    form.reset();
    el("buscaEntrada").value = "";
    setModoEntrada("existente");
    await carregarEntradasTela();
  }
};

el("busca").oninput = mostrar;
el("buscaSaida").oninput = () => preencherSelectPecasSaida(true);
el("buscaSaida").onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    preencherSelectPecasSaida(true);
    if (el("selectPecasSaida").value) el("qtdSaida").focus();
  }
};
el("selectPecasSaida").onchange = atualizarInfoSaldoSaida;
el("qtdSaida").oninput = atualizarInfoSaldoSaida;
el("buscaMarca").oninput = renderizarMarcas;
el("ordemMarcas").onchange = renderizarMarcas;
el("buscaFuncionario").oninput = renderizarFuncionarios;
el("ordemFuncionarios").onchange = renderizarFuncionarios;

el("formSaida").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const r = await fetch("/api/saidas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      peca_id: Number(el("selectPecasSaida").value),
      quantidade: Number(form.quantidade.value),
      motivo: form.motivo.value.trim(),
    }),
  });
  const data = await r.json().catch(() => ({}));
  el("aviso").textContent =
    data.mensagem || data.erro || "Erro ao registrar saída.";
  if (r.ok) {
    form.reset();
    el("buscaSaida").value = "";
    el("selectPecasSaida").value = "";
    await carregarSaidasTela();
  }
};

el("formMarca").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const r = await fetch("/marcas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome: form.nome.value }),
  });
  const texto = await r.text();
  if (r.ok) {
    form.reset();
    await carregarMarcas();
  }
  el("aviso").textContent = texto;
};

el("formFuncionario").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const r = await fetch("/api/funcionarios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      usuario: form.usuario.value.trim(),
      senha: form.senha.value,
    }),
  });
  const data = await r.json().catch(() => ({}));
  el("aviso").textContent = data.mensagem || data.erro || "Erro ao salvar.";
  if (r.ok) {
    form.reset();
    await carregarFuncionarios();
  }
};

setModoEntrada("existente");
carregarUsuario();
abrir("telaSaidas");
