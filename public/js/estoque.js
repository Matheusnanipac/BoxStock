async function carregarPecas() {
  await carregarMarcas();
  const listaPecas = await safeJson("/pecas");
  if (Array.isArray(listaPecas)) estado.pecas = listaPecas;
  mostrar();
}

function mostrar() {
  const termo = (el("busca")?.value || "").trim().toLowerCase();
  el("lista").replaceChildren();
  estado.pecas
    .filter((p) =>
      [p.nome, p.codigo, p.codigo_barras].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(termo),
      ),
    )
    .forEach((p) => {
      const linha = el("lista").insertRow();
      const foto = linha.insertCell();
      if (p.foto) {
        const img = document.createElement("img");
        img.src = "/uploads/" + p.foto;
        foto.append(img);
      }
      [
        p.codigo,
        p.nome,
        p.marca || "-",
        p.quantidade,
        "R$ " + p.preco_custo,
        "R$ " + p.preco_venda,
      ].forEach((v) => (linha.insertCell().textContent = v));

      const acoes = linha.insertCell();
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn-editar";
      btnEditar.textContent = "Editar";
      btnEditar.onclick = () => abrirModalEditar(p);
      acoes.append(btnEditar);
    });
}

function abrirModalEditar(peca) {
  const form = el("formEditarPeca");
  form.reset();
  form.id.value = peca.id;
  form.codigo_barras.value = peca.codigo_barras || "";
  form.nome.value = peca.nome || "";
  form.quantidade.value = peca.quantidade ?? 0;
  form.preco_custo.value = peca.preco_custo ?? 0;
  form.preco_venda.value = peca.preco_venda ?? 0;
  preencherSelectMarcas(el("selectMarcasEditar"), peca.marca_id || "");
  el("modalEditar").showModal();
}
