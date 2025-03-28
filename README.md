# RealTime Transport App

Software Engineering group project team 27

Project 5: Realtime Transport App

Also created specifically for use in this project was the open source [bun2nix](https://github.com/baileyluTCD/bun2nix) for bundling [bun](https://bun.sh/) projects through [nix](nixos.wiki/).

## Developing

### Devenv: Introduction
Because this project has a lot of moving parts and system dependencies, to prevent "it works on my system", we are using a unified developer environment - [devenv](https://devenv.sh/)

This has many advantages for local development over something like docker, as it is far more lightweight and doesn't include footguns like an isolated network.

To get started, see the [devenv setup guide](https://devenv.sh/getting-started/) for your system.

> Note that in WSL you should also make sure you have the [VGU Drivers](https://learn.microsoft.com/en-us/windows/wsl/tutorials/gui-apps) installed in order to see the emulator

### Running the app
Once you have devenv installed, run the full app stack with:
```
devenv up
```

or enter a devlopment shell with all the dependencies installed with:
```
devenv shell
```

### Useful tools
In order to avoid having to start the dev shell, and then launching your editor inside you may want to look into these extensions:

- [direnv](https://direnv.net/) -> completely automatic `devenv shell` entry

#### Neovim

- [Direnv Plugin](https://github.com/direnv/direnv.vim)

#### VSCode

- [Direnv Extension](https://github.com/direnv/direnv-vscode)

### Frontend

To work on the frontend, enter the `frontend/` directory after having started devenv, then focus on the process named `vite`, which is the web compiler/bundler for our frontend.

You can view the frontend in it's current state in your web browser of choice at `http://localhost:5173`.

The frontend can be unit tested by running `devenv test` or `bun test` inside a dev shell in the frontend directory. These are ran before every commit automatically to ensure we only release working code.

### Backend

To work on the backend, enter the `backend/` directory after having started devenv, then focus on the process named `fastapi`, which is the tool we are using to provide a developer environment for our backend.

You may make http requests to the backend with tools like [postman](https://www.postman.com/) or [nushell](https://www.nushell.sh/cookbook/http.html), but fastapi has a built in option. Simply open the page `http://localhost:8000/docs` in your browser, which will **provide documentation** for our backend and also allow you to try out making api requests.

The backend can be unit tested by running `devenv test` or `pytest` inside a dev shell in the backend directory. These are ran before every commit automatically to ensure we only release working code.
