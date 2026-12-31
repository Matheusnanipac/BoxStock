function preencherSelectMarcas(selectEl, selecionadoId = "") {
  if (!selectEl) return;
  selectEl.replaceChildren(
    new Option("Marca", ""),
    ...estado.marcas.map((m) => new Option(m.nome, m.id)),
  );
  selectEl.value = selecionadoId ?? "";
}

function renderizarMarcas() {
  const termo = (el("buscaMarca")?.value || "").trim().toLowerCase();
  const ordem = el("ordemMarcas")?.value || "numero";

  const marcas = estado.marcas
    .filter((m) => {
      if (!termo) return true;
      return (
        String(m.id).includes(termo) ||
        String(m.nome || "")
          .toLowerCase()
          .includes(termo)
      );
    })
    .sort((a, b) =>
      ordem === "numero"
        ? a.id - b.id
        : String(a.nome).localeCompare(String(b.nome), "pt-BR", {
            sensitivity: "base",
          }),
    );

  el("listaMarcas").replaceChildren();
  marcas.forEach((m) => {
    const linha = el("listaMarcas").insertRow();
    linha.insertCell().textContent = m.id;
    linha.insertCell().textContent = m.nome;

    const acoes = linha.insertCell();
    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-editar";
    btnEditar.textContent = "Editar";
    btnEditar.onclick = () => abrirModalEditarMarca(m);
    acoes.append(btnEditar);
  });
}

async function carregarMarcas() {
  const marcas = await safeJson("/marcas");
  if (!Array.isArray(marcas)) return;
  estado.marcas = [...marcas];
  preencherSelectMarcas(el("selectMarcas"));
  preencherSelectMarcas(el("selectMarcasEntrada"));
  renderizarMarcas();
}

function renderizarFuncionarios() {
  const termo = (el("buscaFuncionario")?.value || "").trim().toLowerCase();
  const ordem = el("ordemFuncionarios")?.value || "numero";

  const funcionarios = estado.funcionarios
    .filter((f) => {
      if (!termo) return true;
      return (
        String(f.id).includes(termo) ||
        String(f.usuario || "")
          .toLowerCase()
          .includes(termo)
      );
    })
    .sort((a, b) =>
      ordem === "numero"
        ? a.id - b.id
        : String(a.usuario).localeCompare(String(b.usuario), "pt-BR", {
            sensitivity: "base",
          }),
    );

  el("listaFuncionarios").replaceChildren();
  funcionarios.forEach((f) => {
    const linha = el("listaFuncionarios").insertRow();
    linha.insertCell().textContent = f.id;
    linha.insertCell().textContent = f.usuario;

    const acoes = linha.insertCell();
    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-editar";
    btnEditar.textContent = "Editar";
    btnEditar.onclick = () => abrirModalEditarFuncionario(f);
    acoes.append(btnEditar);
  });
}

async function carregarFuncionarios() {
  const funcionarios = await safeJson("/api/funcionarios");
  if (!Array.isArray(funcionarios)) return;
  estado.funcionarios = funcionarios;
  renderizarFuncionarios();
}

function abrirModalEditarMarca(marca) {
  const form = el("formEditarMarca");
  form.reset();
  form.id.value = marca.id;
  form.nome.value = marca.nome || "";
  el("modalEditarMarca").showModal();
}

function abrirModalEditarFuncionario(func) {
  const form = el("formEditarFuncionario");
  form.reset();
  form.id.value = func.id;
  form.usuario.value = func.usuario || "";
  el("modalEditarFuncionario").showModal();
}
