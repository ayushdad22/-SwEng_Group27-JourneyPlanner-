{pkgs, ...}: let
  site = import ../frontend/webDerivation.nix {inherit pkgs;};
  pythonPackages = import ./pythonPackages.nix {inherit pkgs;};
in {
  # Install system packages - ie required programs or openssl, etc
  packages = with pkgs; [
    # Code formatters
    alejandra
    black
  ];

  env = {
    PYTHONPATH = "${pythonPackages}/${pythonPackages.sitePackages}";
    FRONTEND_SITE_DIR = "${site}/site";
  };

  languages.python.enable = true;

  scripts = {
    "run-in-backend" = {
      exec = ''
        cd backend/ &> /dev/null; exec "$@"
      '';
      description = "Runs a passed command in the backend directory regardless if it is ran in the root or not";
    };
    "generate-env-template" = {
      exec = ''
        echo "Creating new .env file template. Make sure to fill in the values yourself from the #api-keys channel on discord"

        run-in-backend cat <<EOF > .env
        TFI_GTFSR_API_KEY=
        TFI_GTFSR_URL=https://api.nationaltransport.ie/gtfsr/v2
        EOF
      '';
      description = "Initializes a new .env file template with stubs for all the required keys";
    };
  };

  processes = {
    backend.exec = "run-in-backend ${pkgs.fastapi-cli}/bin/fastapi dev src/main.py";
  };

  # Create a redis cache
  services.redis.enable = true;

  # Pre commit hooks for code quality
  pre-commit.hooks = {
    # run unit tests on backend code before committing
    test-backend = {
      enable = true;
      name = "Backend Unit Tests";
      entry = "run-in-backend ${pkgs.python312Packages.pytest}/bin/pytest";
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

  enterShell = ''
    run-in-backend [ ! -f .env ] && printf "\n\n\e[1;34mNOTICE:\e[0m you do not currently have a .env file in the backend folder, this is required to run the backend server properly. Try creating one with 'generate-env-template'.\n\n"
  '';

  outputs = {
    production = import ./derivation.nix {inherit pkgs;};
  };
}
