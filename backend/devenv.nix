{
  pkgs,
  gtfs-data,
  osm-data,
  ...
}: let
  # site = import ../frontend/webDerivation.nix {inherit pkgs;};
  pythonPackages = pkgs.callPackage ./pythonPackages.nix {};

  graphhopper = pkgs.callPackage ./graphhopper/default.nix {};
  graphhopper-config = pkgs.callPackage ./graphhopper/config.nix {
    inherit gtfs-data osm-data;
  };
in {
  # Install system packages - ie required programs or openssl, etc
  packages = with pkgs; [
    # Code formatters
    alejandra
    black

    zsh

    pythonPackages
    python312Packages.pytest

    graphhopper
  ];

  env.FRONTEND_SITE_DIR = "../frontend/dist";

  # Enable Python language support
  languages.python.enable = true;

  # Example scripts (adjust or remove as needed)
  scripts = {
    "run-in-backend" = {
      exec = ''
        cd backend/ &> /dev/null; eval "$@"
      '';
      description = "Runs a passed command in the backend directory regardless of the current location";
    };
    "generate-env-template" = {
      exec = ''
        echo "Creating new .env file template. Make sure to fill in the values from your API-keys channel."

        run-in-backend cat <<EOF > .env
        TFI_GTFSR_SUBSCRIPTION_KEY=
        TFI_GTFSR_URL=https://api.nationaltransport.ie/gtfsr/v2

        GRAPHHOPPER_KEY=
        GRAPHHOPPER_URL=http://localhost:8989
        EOF
      '';
      description = "Initializes a new .env file template with stubs for all the required keys";
    };
  };

  # Define a process to run the backend server
  processes = {
    backend.exec = "run-in-backend ${pkgs.fastapi-cli}/bin/fastapi dev src/main.py";
    graphhopper.exec =
      # Bash
      ''
        run-in-backend ${graphhopper}/bin/graphhopper server ${graphhopper-config}

        # Exit if no errors caught from graphhopper
        if [ $? -eq 0 ]; then
            exit 0
        fi

        echo -e "\nCaught error from graphhopper, clearing cache and trying again!\n"

        run-in-backend rm -rf .graphs

        run-in-backend ${graphhopper}/bin/graphhopper server ${graphhopper-config}
      '';
  };

  # Enable a Redis service (if needed for caching, etc.)
  services.redis.enable = true;

  # Pre-commit hooks for code quality (optional)
  pre-commit.hooks = {
    test-backend = {
      enable = true;
      name = "Backend Unit Tests";
      entry = "run-in-backend ${pkgs.python312Packages.pytest}/bin/pytest";
      pass_filenames = false;
    };

    format-backend = {
      enable = true;
      name = "Backend Code Format";
      entry = ''zsh -c "run-in-backend black './src' && git add ."'';
      pass_filenames = false;
    };
  };

  # When entering the shell, show a notice if a .env file is missing in the backend folder
  enterShell = ''
    run-in-backend [ ! -f .env ] && printf "\n\n\e[1;34mNOTICE:\e[0m You do not currently have a .env file in the backend folder. Create one using 'generate-env-template'.\n\n"
  '';

  outputs = {
    production = pkgs.callPackage ./default.nix {};
  };
}
