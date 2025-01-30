# RealTime Transport App

Software Engineering group project team 27

Project 5: Realtime Transport App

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
