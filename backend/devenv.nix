{
  pkgs,
  frontend,
  ...
}: let
  system = pkgs.system;

  # For now the google transit package does not include python type stubs
  # Here, we just download it directly from the pull request which will introduce them
  google-transit = pkgs.python3Packages.buildPythonPackage {
    pname = "google-transit";
    version = "1.0.0";

    src = pkgs.fetchFromGitHub {
      owner = "sloria";
      repo = "gtfs-realtime-bindings";
      rev = "644f3b96a1a5685afa0e922eaa112d02a7a2fd65";
      sha256 = "sha256-wLsgPe+jwQ+jLI986b5vk4nSrKnEGwIDP+wql4v3BZg=";
    };

    postUnpack = ''
      ${pkgs.protobuf}/bin/protoc --python_out=$sourceRoot/python/google/transit --proto_path=$sourceRoot gtfs-realtime.proto

      mv $sourceRoot/python $sourceRoot-tmp
      sourceRoot=$sourceRoot-tmp
    '';

    doCheck = false;
    pythonImportsCheck = ["google.transit"];
  };

  # Find avalible python packages on
  # https://search.nixos.org/packages?query=python312Packages
  pythonPackages = with pkgs.python312Packages; [
    # Web server tools
    fastapi
    fastapi-cli

    # App configuration
    pydantic-settings

    # Unit testing framework
    pytest

    # Redis sdk
    redis

    # Real time transport api
    google-transit
    protobuf

    # HTTP Requests
    httpx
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

  env.FRONTEND_SITE_DIR = "${frontend.packages.${system}.web}/site";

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

  enterShell = ''
    run-in-backend [ ! -f .env ] && printf "\n\n\e[1;34mNOTICE:\e[0m you do not currently have a .env file in the backend folder, this is required to run the backend server properly. Try creating one with 'generate-env-template'.\n\n"
  '';
}
