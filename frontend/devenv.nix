{pkgs, ...} @ inputs: let
  bun2nix = inputs.bun2nix.defaultPackage.${pkgs.system};

  # Install node packages
  nodePackages = with pkgs.nodePackages; [
    prettier
  ];

  systemPackages = with pkgs; [
    zsh
    bun2nix.bin
  ];
in {
  # Load packages
  packages = nodePackages ++ systemPackages;

  android = {
    enable = true;
    reactNative.enable = true;
  };

  scripts = {
    "run-in-frontend" = {
      exec = ''
        cd frontend/ &> /dev/null; eval "$@"
      '';
      description = "Runs a passed command in the frontend directory regardless if it is ran in the root or not";
    };
    "create-avd" = {
      exec = ''
        avdmanager create avd --force --name phone --package 'system-images;android-34-ext12;google_apis_playstore;x86_64'
      '';
      description = "Creates a new android virtual device which is compatible with our project";
    };
  };

  # Install js and ts
  languages = {
    javascript = {
      enable = true;
      # Use bun to build instead of node for speed improvement
      bun.enable = true;
      npm.enable = true;
    };

    typescript.enable = true;
  };

  # Pre commit hooks for code quality
  pre-commit.hooks = {
    # Run unit tests on frontend code before committing
    frontend-test = {
      enable = true;
      name = "Frontend Unit Tests";
      entry = "run-in-frontend bunx jest";
      pass_filenames = false;
    };

    # Format javascript code
    frontend-format = {
      enable = true;
      name = "Frontend Code Format";
      entry = ''zsh -c "run-in-frontend prettier './app' && git add ."'';
      pass_filenames = false;
    };
  };

  # Start dev server
  processes.frontend.exec = "run-in-frontend bun run web";

  # Reload js deps on shell enter
  enterShell = ''
    run-in-frontend bun install
  '';

  outputs = {
    production.web = pkgs.callPackage ./webDerivation.nix {inherit bun2nix;};
  };
}
