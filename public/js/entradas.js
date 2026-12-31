function setModoEntrada(modo) {
  const ehNovo = modo === "novo";
  el("modoEntrada").value = ehNovo ? "novo" : "existente";
  el("btnModoExistente").classList.toggle("ativo", !ehNovo);
  el("btnModoNovo").classList.toggle("ativo", ehNovo);
  el("blocoEntradaExistente").hidden = ehNovo;
  el("blocoEntradaNovo").hidden = !ehNovo;
  el("selectPecasEntrada").required = !ehNovo;
  el("novoNomeEntrada").required = ehNovo;
}

function preencherSelectPecasEntrada(autoSelecionarExato = false) {
  const termo = (el("buscaEntrada")?.value || "").trim().toLowerCase();
  const filtradas = estado.pecas.filter((p) => {
    if (!termo) return true;
    return [p.nome, p.codigo, p.codigo_barras].some((v) =>
      String(v || "")
        .toLowerCase()
        .includes(termo),
    );
  });

  const select = el("selectPecasEntrada");
  if (!select) return;
  const anterior = select.value;

  select.replaceChildren(
    new Option(
      filtradas.length ? "Selecione a peça" : "Nenhuma peça encontrada",
      "",
    ),
    ...filtradas.map(
      (p) =>
        new Option(`${p.codigo} - ${p.nome} (Estoque: ${p.quantidade})`, p.id),
    ),
  );

  const exata = termo
    ? filtradas.find(
        (p) =>
          String(p.codigo_barras || "").toLowerCase() === termo ||
          String(p.codigo || "").toLowerCase() === termo,
      )
    : null;

  if (exata && autoSelecionarExato) select.value = String(exata.id);
  else if (filtradas.some((p) => String(p.id) === anterior))
    select.value = anterior;
  else if (termo && filtradas.length === 1)
    select.value = String(filtradas[0].id);

  atualizarInfoSaldoEntrada();
}

function atualizarInfoSaldoEntrada() {
  const box = el("infoSaldoEntrada");
  const select = el("selectPecasEntrada");
  if (!box || !select) return;

  const peca = estado.pecas.find((p) => String(p.id) === select.value);
  box.replaceChildren();

  if (!peca) {
    const span = document.createElement("span");
    span.textContent = "Selecione uma peça para ver estoque, custo e subtotal.";
    box.append(span);
    return;
  }

  if (peca.foto) {
    const img = document.createElement("img");
    img.src = "/uploads/" + peca.foto;
    img.alt = peca.nome;
    box.append(img);
  }

  const info = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = peca.nome;
  const small = document.createElement("small");
  small.textContent = `${peca.marca || "Sem marca"} · ${peca.codigo}`;
  info.append(strong, document.createElement("br"), small);

  const qtd = Math.max(0, Number(el("qtdEntrada")?.value || 0));
  const custoDigitado = el("custoEntrada")?.value;
  const custo =
    custoDigitado !== ""
      ? Number(custoDigitado)
      : Number(peca.preco_custo || 0);
  const total = (qtd * custo).toFixed(2);

  box.append(
    info,
    criarLinhaResumo("Estoque", String(peca.quantidade)),
    criarLinhaResumo("Custo un.", `R$ ${custo.toFixed(2)}`),
    criarLinhaResumo("Subtotal", `R$ ${total}`),
  );
}

async function carregarEntradasTela() {
  await carregarMarcas();
  const listaPecas = await safeJson("/pecas");
  if (Array.isArray(listaPecas)) estado.pecas = listaPecas;
  preencherSelectPecasEntrada(true);

  const entradas = await safeJson("/api/entradas");
  if (!Array.isArray(entradas)) {
    el("aviso").textContent = "Histórico de entradas indisponível.";
    return;
  }

  const mapaEstoque = new Map(
    estado.pecas.map((p) => [p.codigo, p.quantidade]),
  );
  el("listaEntradas").replaceChildren();

  entradas.forEach((e) => {
    const linha = el("listaEntradas").insertRow();
    const dataFmt = e.criado_em
      ? new Date(e.criado_em).toLocaleString("pt-BR")
      : "-";
    const custoUnit = Number(e.custo_unitario || 0);
    const totalLinha = (Number(e.quantidade || 0) * custoUnit).toFixed(2);
    const estoqueAtual = mapaEstoque.get(e.codigo) ?? e.estoque_atual ?? "-";

    [
      dataFmt,
      e.codigo,
      e.peca_nome,
      e.marca || "-",
      estoqueAtual,
      e.quantidade,
      "R$ " + custoUnit.toFixed(2),
      "R$ " + totalLinha,
      e.responsavel || "-",
      e.documento || "-",
    ].forEach((v) => (linha.insertCell().textContent = v));
  });
}
