{pkgs, ...} @ inputs: let
  bun2nix = inputs.bun2nix.defaultPackage.${pkgs.system};

  bunWrapper = with pkgs;
    runCommandLocal "bun-wrapped" {
      nativeBuildInputs = [
        makeWrapper
      ];
    } ''
      makeWrapper ${bun}/bin/bun $out/bin/bun \
        --prefix PATH : ${lib.makeBinPath [nodejs]}

      makeWrapper ${bun}/bin/bunx $out/bin/bunx \
        --prefix PATH : ${lib.makeBinPath [nodejs]}
    '';

  # Install node packages
  nodePackages = with pkgs.nodePackages; [
    prettier
  ];

  systemPackages = with pkgs; [
    zsh
    bun2nix.bin
    bunWrapper
  ];
in {
  # Load packages
  packages = nodePackages ++ systemPackages;

  android = {
    enable = true;
    reactNative.enable = true;
  };

  languages.javascript.npm.enable = pkgs.lib.mkForce false;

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
    node.exec = "bun $@";
    npm.exec = "bun $@";
    npx.exec = "bunx $@";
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
    web = pkgs.callPackage ./webDerivation.nix {inherit bun2nix;};
    # android = pkgs.callPackage ./androidDerivation.nix {inherit bun2nix;};
  };
}
