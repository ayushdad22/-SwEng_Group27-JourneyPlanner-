{pkgs, ...}: let
  # Find avalible python packages on
  # https://search.nixos.org/packages?query=python312Packages
  pythonPackages = with pkgs.python312Packages; [
    # Web server tools
    httpx
    fastapi
    fastapi-cli

    # Python LSP
    jedi-language-server

    # Unit testing framework
    pytest

    # Real time transport api
    pygtfs
  ];

  # Install system packages - ie required programs or a c compiler, etc
  systemPackages = with pkgs; [
    # Nix language server
    nil

    # Code formatters
    alejandra
    black
  ];
in {
  # Add packages to the environment
  packages = pythonPackages ++ systemPackages;

  languages.python.enable = true;

  processes = {
    fast-api.exec = "fastapi dev src/main.py";
  };

  # Create a postgres database
  services.postgres = {
    enable = true;
    initialDatabases = [
      {
        name = "transportapp";
        user = "team27";
        pass = "development123";
      }
    ];
    listen_addresses = "127.0.0.1";
  };

  # Pre commit hooks for code quality
  pre-commit.hooks = {
    # run unit tests on python code before committing
    pytest = {
      enable = true;
      name = "Python Unit Tests";
      entry = ''
        sh -c "pytest . && git add ."
      '';
      pass_filenames = false;
    };

    # format python code
    black = {
      enable = true;
      name = "Python Code Format";
      entry = ''
        sh -c "black . && git add ."
      '';
      pass_filenames = false;
    };

    # format nix code
    alejandra = {
      enable = true;
      name = "Nix Code Format";
      entry = ''
        sh -c "alejandra . && git add ."
      '';
      pass_filenames = false;
    };
  };

  enterTest = ''
    pytest
  '';
}
