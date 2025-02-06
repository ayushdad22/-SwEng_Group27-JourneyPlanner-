{pkgs, ...}: let
  # Find avalible python packages on
  # https://search.nixos.org/packages?query=python312Packages
  pythonPackages = with pkgs.python312Packages; [
    # Web server tools
    httpx
    fastapi
    fastapi-cli

    # Unit testing framework
    pytest

    # Redis sdk
    redis

    # Real time transport api
    pygtfs
  ];

  # Install system packages - ie required programs or openssl, etc
  systemPackages = with pkgs; [
    # Code formatters
    alejandra
    black
  ];
in {
  # Add packages to the environment
  packages = pythonPackages ++ systemPackages;

  languages.python.enable = true;

  scripts."run-in-backend" = {
    exec = ''
      cd backend/ &> /dev/null; exec "$@"
    '';
    description = "Runs a passed command in the backend directory regardless if it is ran in the root or not";
  };

  processes = {
    backend.exec = "run-in-backend fastapi dev src/main.py";
  };

  # Create a redis cache
  services.redis.enable = true;

  # Pre commit hooks for code quality
  pre-commit.hooks = {
    # run unit tests on backend code before committing
    test-backend = {
      enable = true;
      name = "Backend Unit Tests";
      entry = "run-in-backend pytest";
      pass_filenames = false;
    };

    # format backend code
    format-backend = {
      enable = true;
      name = "Backend Code Format";
      entry = ''sh -c "run-in-backend black './src' && git add ."'';
      pass_filenames = false;
    };
  };
}
