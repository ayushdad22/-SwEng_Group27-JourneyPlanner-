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

  # List of Python packages to include in our environment.
  pythonPackages = with pkgs.python312Packages; [
    # Web server tools
    fastapi
    fastapi-cli

    networkx

    geopy
    # App configuration
    pydantic-settings

    # Unit testing framework
    pytest

    # Redis SDK
    redis

    # Real time transport API (custom build)
    google-transit
    protobuf

    # HTTP Requests
    httpx
  ];

  # System packages—programs and tools required on your system.
  systemPackages = with pkgs; [
    alejandra
    black
  ];
in {
  # Create an environment with both Python and system packages
  packages = pythonPackages ++ systemPackages;

  # Enable Python language support
  env.FRONTEND_SITE_DIR = "${frontend.packages.${system}.web}/site";

  languages.python.enable = true;

  # Example scripts (adjust or remove as needed)
  scripts = {
    "run-in-backend" = {
      exec = ''
        cd backend/ &> /dev/null; exec "$@"
      '';
      description = "Runs a passed command in the backend directory regardless of the current location";
    };
    "generate-env-template" = {
      exec = ''
        echo "Creating new .env file template. Make sure to fill in the values from your API-keys channel."

        run-in-backend cat <<EOF > .env
        TFI_GTFSR_API_KEY=
        TFI_GTFSR_URL=https://api.nationaltransport.ie/gtfsr/v2
        EOF
      '';
      description = "Initializes a new .env file template with stubs for all the required keys";
    };
  };

  # Define a process to run the backend server
  processes = {
    backend.exec = "run-in-backend fastapi dev src/main.py";
  };

  # Enable a Redis service (if needed for caching, etc.)
  services.redis.enable = true;

  # Pre-commit hooks for code quality (optional)
  pre-commit.hooks = {
    test-backend = {
      enable = true;
      name = "Backend Unit Tests";
      entry = "run-in-backend pytest";
      pass_filenames = false;
    };

    format-backend = {
      enable = true;
      name = "Backend Code Format";
      entry = ''sh -c "run-in-backend black './src' && git add ."'';
      pass_filenames = false;
    };
  };

  # When entering the shell, show a notice if a .env file is missing in the backend folder
  enterShell = ''
    run-in-backend [ ! -f .env ] && printf "\n\n\e[1;34mNOTICE:\e[0m You do not currently have a .env file in the backend folder. Create one using 'generate-env-template'.\n\n"
  '';
}
