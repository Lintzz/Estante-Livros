# 🚀 Estante Livros

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

> Aplicativo para gerenciar sua biblioteca pessoal, conectando você aos seus livros de forma simples e rápida.

## 📋 Tabela de Conteúdos

- [Sobre](#-sobre)
- [Features](#-features)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Como Rodar](#-como-rodar)
- [Licença](#-licença)
- [Contato](#-contato)

---

## 📖 Sobre

O Estante Livros é um aplicativo desenvolvido para ajudar leitores a organizarem sua coleção de forma prática. A ideia é ter controle sobre o que você já leu, o que deseja ler e seus títulos favoritos, automatizando o gerenciamento da sua estante.

---

## ✨ Features

- [x] Autenticação de usuários via Google (Firebase Auth)
- [x] Sincronização de dados da estante em tempo real
- [x] Upload de imagens (capas de livros) via câmera ou galeria
- [x] Modo noturno

---

## 💻 Tecnologias Utilizadas

As principais ferramentas, linguagens e bibliotecas usadas na construção do projeto:

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/)
- [Firebase](https://firebase.google.com/)
- [TypeScript](https://www.typescriptlang.org/)

---

## 🚀 Como Rodar

### Pré-requisitos

Antes de começar, você vai precisar ter instalado na sua máquina o [Node.js](https://nodejs.org/en/) e o [Git](https://git-scm.com/). Além disso, é bom ter um editor para trabalhar com o código, como o [VSCode](https://code.visualstudio.com/), e o app do **Expo Go** instalado no seu celular (ou um emulador configurado).

### Instalação e Execução

1. **Clone o repositório e instale as dependências:**

```bash
$ git clone https://github.com/Lintzz/estante-livros.git
$ cd estante-livros
$ npm install
```

2. **Configuração do Firebase:**

- Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
- Registre um aplicativo Android no projeto e faça o download do arquivo `google-services.json`.
- Adicione o arquivo `google-services.json` na pasta raiz do projeto.

3. **Variáveis de Ambiente:**

- Copie o arquivo de exemplo e preencha com as suas chaves do Firebase e Cloudinary:

```bash
$ cp .env.example .env
```

4. **Execute a aplicação:**

```bash
$ npm start
```

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## ✉️ Contato

Alexandre Lintz - [alexandrelintz.1999@gmail.com](mailto:alexandrelintz.1999@gmail.com)

GitHub: [Lintzz](https://github.com/Lintzz)
