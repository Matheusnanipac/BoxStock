const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("./db");
const { proteger, gerarHash } = require("./auth");

const app = express();
const pastaFotos = path.join(__dirname, "uploads");

app.use(express.json());

// Ativa sessão, /login, /logout e bloqueia rotas/arquivos abaixo sem login
proteger(app, db);

app.get("/api/eu", (req, res) => {
  res.json({ usuario: req.session.usuario || "" });
});

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(pastaFotos));

const tipos = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: pastaFotos,
    filename: (req, file, cb) => cb(null, Date.now() + tipos[file.mimetype]),
  }),
  fileFilter: (req, file, cb) => cb(null, file.mimetype in tipos),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Listar funcionários (nunca retorna senha)
app.get("/api/funcionarios", async (req, res) => {
  try {
    const [linhas] = await db.query(
      "SELECT id, usuario FROM usuarios ORDER BY usuario",
    );
    res.json(linhas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao carregar funcionários." });
  }
});

// Cadastrar funcionário (usa o mesmo formato sal:hash do criar-usuario.js)
app.post("/api/funcionarios", async (req, res) => {
  const usuario = req.body.usuario?.trim();
  const senha = req.body.senha || "";

  if (!usuario || senha.length < 4) {
    return res
      .status(400)
      .json({ erro: "Informe usuário e senha (mínimo 4 caracteres)." });
  }

  try {
    const [existe] = await db.query(
      "SELECT id FROM usuarios WHERE usuario = ?",
      [usuario],
    );
    if (existe.length > 0) {
      return res.status(409).json({ erro: "Esse usuário já existe." });
    }

    await db.query("INSERT INTO usuarios (usuario, senha) VALUES (?, ?)", [
      usuario,
      gerarHash(senha),
    ]);

    res.status(201).json({ ok: true, mensagem: "Funcionário cadastrado!" });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao cadastrar funcionário." });
  }
});

// Editar usuário e/ou senha de funcionário
app.put("/api/funcionarios/:id", async (req, res) => {
  const id = Number(req.params.id);
  const usuario = req.body.usuario?.trim();
  const senha = req.body.senha || "";

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID de funcionário inválido." });
  }
  if (!usuario) {
    return res.status(400).json({ erro: "Informe o usuário." });
  }
  if (senha && senha.length < 4) {
    return res
      .status(400)
      .json({ erro: "A nova senha deve ter pelo menos 4 caracteres." });
  }

  try {
    const [atual] = await db.query(
      "SELECT id, usuario FROM usuarios WHERE id = ?",
      [id],
    );
    if (atual.length === 0) {
      return res.status(404).json({ erro: "Funcionário não encontrado." });
    }

    const [duplicado] = await db.query(
      "SELECT id FROM usuarios WHERE usuario = ? AND id <> ?",
      [usuario, id],
    );
    if (duplicado.length > 0) {
      return res.status(409).json({ erro: "Esse usuário já existe." });
    }

    if (senha) {
      await db.query(
        "UPDATE usuarios SET usuario = ?, senha = ? WHERE id = ?",
        [usuario, gerarHash(senha), id],
      );
    } else {
      await db.query("UPDATE usuarios SET usuario = ? WHERE id = ?", [
        usuario,
        id,
      ]);
    }

    if (req.session.usuarioId === id) {
      req.session.usuario = usuario;
    }

    res.json({ ok: true, mensagem: "Funcionário atualizado!" });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao atualizar funcionário." });
  }
});

app.get("/marcas", async (req, res) => {
  const [marcas] = await db.query("SELECT * FROM marcas ORDER BY nome");
  res.json(marcas);
});

app.get("/pecas/barras/:codigo", async (req, res) => {
  const [pecas] = await db.query(
    "SELECT * FROM pecas WHERE codigo_barras = ?",
    [req.params.codigo],
  );
  res.json(pecas[0] || null);
});

app.post("/pecas", upload.single("foto"), async (req, res) => {
  const { codigo_barras, nome, marca_id, preco_custo, preco_venda } = req.body;
  let conexao;
  try {
    conexao = await db.getConnection();
    await conexao.beginTransaction();

    const [resultado] = await conexao.query(
      `INSERT INTO pecas (codigo, codigo_barras, nome, marca_id, preco_custo, preco_venda, foto)
       VALUES (UUID(), ?, ?, ?, ?, ?, ?)`,
      [
        codigo_barras || null,
        nome,
        marca_id || null,
        preco_custo || 0,
        preco_venda || 0,
        req.file?.filename || null,
      ],
    );

    const codigo = "P" + String(resultado.insertId).padStart(6, "0");
    await conexao.query("UPDATE pecas SET codigo = ? WHERE id = ?", [
      codigo,
      resultado.insertId,
    ]);

    await conexao.commit();
    res.send("Peça cadastrada! Código: " + codigo);
  } catch (erro) {
    if (conexao) await conexao.rollback();
    if (req.file) fs.unlinkSync(req.file.path);
    console.error(erro);
    res.status(400).send("Erro ao salvar. O código de barras já existe?");
  } finally {
    conexao?.release();
  }
});

app.put("/pecas/:id", upload.single("foto"), async (req, res) => {
  const id = Number(req.params.id);
  const {
    codigo_barras,
    nome,
    marca_id,
    quantidade,
    preco_custo,
    preco_venda,
  } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).send("ID de peça inválido.");
  }

  let conexao;
  try {
    conexao = await db.getConnection();

    const [atuais] = await conexao.query(
      "SELECT foto FROM pecas WHERE id = ?",
      [id],
    );
    if (atuais.length === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).send("Peça não encontrada.");
    }

    const fotoAnterior = atuais[0].foto;
    const novaFoto = req.file ? req.file.filename : fotoAnterior;

    await conexao.query(
      `UPDATE pecas
       SET codigo_barras = ?,
           nome = ?,
           marca_id = ?,
           quantidade = ?,
           preco_custo = ?,
           preco_venda = ?,
           foto = ?
       WHERE id = ?`,
      [
        codigo_barras?.trim() || null,
        nome?.trim(),
        marca_id || null,
        Number(quantidade ?? 0),
        Number(preco_custo ?? 0),
        Number(preco_venda ?? 0),
        novaFoto,
        id,
      ],
    );

    if (req.file && fotoAnterior) {
      const caminhoAntigo = path.join(pastaFotos, fotoAnterior);
      if (fs.existsSync(caminhoAntigo)) fs.unlinkSync(caminhoAntigo);
    }

    res.send("Peça atualizada!");
  } catch (erro) {
    if (req.file) fs.unlinkSync(req.file.path);
    console.error(erro);
    res.status(400).send("Erro ao atualizar. O código de barras já existe?");
  } finally {
    conexao?.release();
  }
});

app.get("/pecas", async (req, res) => {
  const [pecas] = await db.query(
    `SELECT p.*, m.nome AS marca FROM pecas p
     LEFT JOIN marcas m ON m.id = p.marca_id
     ORDER BY p.nome`,
  );
  res.json(pecas);
});

app.post("/marcas", async (req, res) => {
  const nome = req.body.nome?.trim();
  if (!nome) return res.status(400).send("Informe o nome.");
  try {
    await db.query("INSERT INTO marcas (nome) VALUES (?)", [nome]);
    res.send("Marca cadastrada!");
  } catch (erro) {
    console.error(erro);
    res.status(400).send("Erro: essa marca já existe?");
  }
});

app.put("/marcas/:id", async (req, res) => {
  const id = Number(req.params.id);
  const nome = req.body.nome?.trim();

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).send("ID de marca inválido.");
  }
  if (!nome) {
    return res.status(400).send("Informe o nome.");
  }

  try {
    const [atual] = await db.query("SELECT id FROM marcas WHERE id = ?", [id]);
    if (atual.length === 0) {
      return res.status(404).send("Marca não encontrada.");
    }

    const [duplicada] = await db.query(
      "SELECT id FROM marcas WHERE nome = ? AND id <> ?",
      [nome, id],
    );
    if (duplicada.length > 0) {
      return res.status(409).send("Erro: essa marca já existe.");
    }

    await db.query("UPDATE marcas SET nome = ? WHERE id = ?", [nome, id]);
    res.send("Marca atualizada!");
  } catch (erro) {
    console.error(erro);
    res.status(400).send("Erro ao atualizar marca.");
  }
});

// Histórico de entradas
app.get("/api/entradas", async (req, res) => {
  try {
    const [entradas] = await db.query(
      `SELECT e.id, e.quantidade, e.custo_unitario, e.documento, e.criado_em,
              p.codigo, p.codigo_barras, p.nome AS peca_nome, p.quantidade AS estoque_atual,
              m.nome AS marca,
              u.usuario AS responsavel
       FROM entradas_pecas e
       INNER JOIN pecas p ON p.id = e.peca_id
       LEFT JOIN marcas m ON m.id = p.marca_id
       LEFT JOIN usuarios u ON u.id = e.usuario_id
       ORDER BY e.id DESC
       LIMIT 100`,
    );
    res.json(entradas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao carregar histórico de entradas." });
  }
});

// Registrar entrada de mercadoria (cadastra peça nova se necessário)
app.post("/api/entradas", upload.single("foto"), async (req, res) => {
  const modo = req.body.modo === "novo" ? "novo" : "existente";
  const quantidade = Number(req.body.quantidade);
  const documento = req.body.documento?.trim() || null;

  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res
      .status(400)
      .json({ erro: "Informe uma quantidade maior que zero." });
  }

  let conexao;
  try {
    conexao = await db.getConnection();
    await conexao.beginTransaction();

    let pecaId = Number(req.body.peca_id);
    let custoUnitario = Number(req.body.custo_unitario);
    let pecaCriada = false;

    if (modo === "novo") {
      const nome = req.body.nome?.trim();
      const codigoBarras = req.body.codigo_barras?.trim() || null;
      const marcaId = req.body.marca_id ? Number(req.body.marca_id) : null;
      const precoCusto =
        req.body.preco_custo !== undefined && req.body.preco_custo !== ""
          ? Number(req.body.preco_custo)
          : req.body.custo_unitario !== undefined &&
              req.body.custo_unitario !== ""
            ? Number(req.body.custo_unitario)
            : 0;
      const precoVenda =
        req.body.preco_venda !== undefined && req.body.preco_venda !== ""
          ? Number(req.body.preco_venda)
          : 0;

      if (!nome) {
        await conexao.rollback();
        if (req.file) fs.unlinkSync(req.file.path);
        return res
          .status(400)
          .json({ erro: "Informe o nome da peça para cadastrar." });
      }

      const [resultado] = await conexao.query(
        `INSERT INTO pecas
           (codigo, codigo_barras, nome, marca_id, quantidade, preco_custo, preco_venda, foto)
         VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?)`,
        [
          codigoBarras,
          nome,
          marcaId,
          quantidade,
          precoCusto,
          precoVenda,
          req.file?.filename || null,
        ],
      );

      pecaId = resultado.insertId;
      const codigo = "P" + String(pecaId).padStart(6, "0");
      await conexao.query("UPDATE pecas SET codigo = ? WHERE id = ?", [
        codigo,
        pecaId,
      ]);

      custoUnitario =
        Number.isFinite(custoUnitario) && req.body.custo_unitario !== ""
          ? custoUnitario
          : precoCusto;
      pecaCriada = true;
    } else {
      if (!Number.isInteger(pecaId) || pecaId <= 0) {
        await conexao.rollback();
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ erro: "Selecione uma peça válida." });
      }

      const [linhas] = await conexao.query(
        "SELECT id, quantidade, preco_custo FROM pecas WHERE id = ? FOR UPDATE",
        [pecaId],
      );
      if (linhas.length === 0) {
        await conexao.rollback();
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(404).json({ erro: "Peça não encontrada." });
      }

      const peca = linhas[0];
      const novoSaldo = Number(peca.quantidade) + quantidade;
      custoUnitario =
        Number.isFinite(custoUnitario) && req.body.custo_unitario !== ""
          ? custoUnitario
          : Number(peca.preco_custo ?? 0);

      await conexao.query(
        "UPDATE pecas SET quantidade = ?, preco_custo = ? WHERE id = ?",
        [novoSaldo, custoUnitario, pecaId],
      );
    }

    await conexao.query(
      `INSERT INTO entradas_pecas (peca_id, usuario_id, quantidade, custo_unitario, documento)
       VALUES (?, ?, ?, ?, ?)`,
      [
        pecaId,
        req.session.usuarioId || null,
        quantidade,
        custoUnitario,
        documento,
      ],
    );

    await conexao.commit();

    const [atualizada] = await conexao.query(
      "SELECT quantidade FROM pecas WHERE id = ?",
      [pecaId],
    );

    res.status(201).json({
      ok: true,
      mensagem: pecaCriada
        ? `Peça cadastrada e entrada registrada! Estoque: ${atualizada[0].quantidade}.`
        : `Entrada registrada! Estoque atual: ${atualizada[0].quantidade}.`,
    });
  } catch (erro) {
    if (conexao) await conexao.rollback();
    if (req.file) fs.unlinkSync(req.file.path);
    console.error(erro);
    res.status(400).json({
      erro: "Erro ao registrar entrada. O código de barras já existe?",
    });
  } finally {
    conexao?.release();
  }
});

// Histórico de saídas
app.get("/api/saidas", async (req, res) => {
  try {
    const [saidas] = await db.query(
      `SELECT s.id, s.quantidade, s.preco_unitario, s.motivo, s.criado_em,
              p.codigo, p.codigo_barras, p.nome AS peca_nome,
              m.nome AS marca,
              u.usuario AS responsavel
       FROM saidas_pecas s
       INNER JOIN pecas p ON p.id = s.peca_id
       LEFT JOIN marcas m ON m.id = p.marca_id
       LEFT JOIN usuarios u ON u.id = s.usuario_id
       ORDER BY s.id DESC
       LIMIT 100`,
    );
    res.json(saidas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao carregar histórico de saídas." });
  }
});

// Registrar saída de mercadoria (baixa atômica)
app.post("/api/saidas", async (req, res) => {
  const pecaId = Number(req.body.peca_id);
  const quantidade = Number(req.body.quantidade);
  const motivo = req.body.motivo?.trim() || null;

  if (!Number.isInteger(pecaId) || pecaId <= 0) {
    return res.status(400).json({ erro: "Selecione uma peça válida." });
  }
  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    return res
      .status(400)
      .json({ erro: "Informe uma quantidade maior que zero." });
  }

  let conexao;
  try {
    conexao = await db.getConnection();
    await conexao.beginTransaction();

    const [linhas] = await conexao.query(
      "SELECT id, quantidade, preco_venda FROM pecas WHERE id = ? FOR UPDATE",
      [pecaId],
    );
    if (linhas.length === 0) {
      await conexao.rollback();
      return res.status(404).json({ erro: "Peça não encontrada." });
    }

    const peca = linhas[0];
    if (peca.quantidade < quantidade) {
      await conexao.rollback();
      return res.status(409).json({
        erro: `Estoque insuficiente. Disponível: ${peca.quantidade}.`,
      });
    }

    const novaQtd = peca.quantidade - quantidade;
    await conexao.query("UPDATE pecas SET quantidade = ? WHERE id = ?", [
      novaQtd,
      pecaId,
    ]);

    await conexao.query(
      `INSERT INTO saidas_pecas (peca_id, usuario_id, quantidade, preco_unitario, motivo)
       VALUES (?, ?, ?, ?, ?)`,
      [
        pecaId,
        req.session.usuarioId || null,
        quantidade,
        peca.preco_venda ?? 0,
        motivo,
      ],
    );

    await conexao.commit();
    res.status(201).json({
      ok: true,
      mensagem: `Saída registrada! Saldo restante: ${novaQtd}.`,
    });
  } catch (erro) {
    if (conexao) await conexao.rollback();
    console.error(erro);
    res.status(500).json({ erro: "Erro ao registrar saída." });
  } finally {
    conexao?.release();
  }
});

app.listen(3000, () => console.log("Servidor em http://localhost:3000"));
