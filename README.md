# 📦 BoxStock

### Sistema Web de Gerenciamento de Estoque

O **BoxStock** é um sistema web de gerenciamento de estoque desenvolvido para facilitar o controle de produtos e o acompanhamento das movimentações de entrada e saída.

O projeto busca oferecer uma interface intuitiva e ferramentas para organizar as operações de estoque de maneira prática e eficiente.

## 🚀 Funcionalidades

- 👤 Autenticação de usuários.
- 📋 Cadastro e gerenciamento de produtos.
- 📥 Registro de entradas no estoque.
- 📤 Registro de saídas do estoque.
- 📊 Consulta e acompanhamento dos produtos.
- 🗂️ Organização das movimentações.

## 🛠️ Tecnologias utilizadas

**Backend**

- Node.js
- Express 5
- MySQL2
- Express Session
- Multer

**Frontend**

- HTML5
- CSS3
- JavaScript

**Banco de dados**

- MySQL

## 📂 Estrutura do projeto

```text
BoxStock/
├── public/
│   ├── css/
│   │   └── app.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── cadastros.js
│   │   ├── entradas.js
│   │   ├── estoque.js
│   │   └── saidas.js
│   └── index.html
├── auth.js
├── criar-usuario.js
├── db.js
├── server.js
├── package.json
├── package-lock.json
└── .gitignore
```

## ⚙️ Instalação e execução

### 1. Clone o repositório

```bash
git clone https://github.com/Matheusnanipac/BoxStock.git
```

### 2. Acesse a pasta

```bash
cd BoxStock
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Configure o banco de dados

Configure o MySQL e ajuste as informações de conexão conforme as configurações utilizadas no arquivo `db.js`.

### 5. Inicie o servidor

```bash
node server.js
```

Acesse a aplicação pelo endereço local configurado no servidor.

## 🎯 Objetivo do projeto

O BoxStock foi desenvolvido como um projeto de aprendizado e aplicação prática de conhecimentos em desenvolvimento web, integração com banco de dados e construção de sistemas de gerenciamento.

## 👨‍💻 Desenvolvedor

**Matheus Nani**

- GitHub: [@Matheusnanipac](https://github.com/Matheusnanipac)

---

⭐ Se gostou do projeto, considere deixar uma estrela no repositório!
