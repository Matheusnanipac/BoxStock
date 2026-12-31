function preencherSelectPecasSaida(autoSelecionarExato = false) {
  const termo = (el("buscaSaida")?.value || "").trim().toLowerCase();
  const filtradas = estado.pecas.filter((p) => {
    if (!termo) return true;
    return [p.nome, p.codigo, p.codigo_barras].some((v) =>
      String(v || "")
        .toLowerCase()
        .includes(termo),
    );
  });

  const select = el("selectPecasSaida");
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

  atualizarInfoSaldoSaida();
}

function atualizarInfoSaldoSaida() {
  const box = el("infoSaldoSaida");
  const select = el("selectPecasSaida");
  if (!box || !select) return;

  const peca = estado.pecas.find((p) => String(p.id) === select.value);
  box.replaceChildren();

  if (!peca) {
    const span = document.createElement("span");
    span.textContent = "Selecione uma peça para ver estoque, preço e subtotal.";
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

  const qtd = Math.max(0, Number(el("qtdSaida")?.value || 0));
  const preco = Number(peca.preco_venda || 0);
  const total = (qtd * preco).toFixed(2);

  box.append(
    info,
    criarLinhaResumo("Estoque", String(peca.quantidade)),
    criarLinhaResumo("Unitário", `R$ ${preco.toFixed(2)}`),
    criarLinhaResumo("Subtotal", `R$ ${total}`),
  );
}

async function carregarSaidasTela() {
  const listaPecas = await safeJson("/pecas");
  if (Array.isArray(listaPecas)) estado.pecas = listaPecas;
  preencherSelectPecasSaida(true);

  const saidas = await safeJson("/api/saidas");
  if (!Array.isArray(saidas)) {
    el("aviso").textContent = "Histórico de saídas indisponível.";
    return;
  }

  const mapaEstoque = new Map(
    estado.pecas.map((p) => [p.codigo, p.quantidade]),
  );
  el("listaSaidas").replaceChildren();

  saidas.forEach((s) => {
    const linha = el("listaSaidas").insertRow();
    const dataFmt = s.criado_em
      ? new Date(s.criado_em).toLocaleString("pt-BR")
      : "-";
    const precoUnit = Number(s.preco_unitario || 0);
    const totalLinha = (Number(s.quantidade || 0) * precoUnit).toFixed(2);
    const estoqueAtual = mapaEstoque.get(s.codigo) ?? s.estoque_atual ?? "-";

    [
      dataFmt,
      s.codigo,
      s.peca_nome,
      s.marca || "-",
      estoqueAtual,
      s.quantidade,
      "R$ " + precoUnit.toFixed(2),
      "R$ " + totalLinha,
      s.responsavel || "-",
      s.motivo || "-",
    ].forEach((v) => (linha.insertCell().textContent = v));
  });
}
