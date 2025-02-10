{pkgs, ...}: let
  # Install node packages
  nodePackages = with pkgs.nodePackages; [
    prettier
  ];
in {
  # Load packages
  packages = nodePackages;

  android = {
    enable = true;
    reactNative.enable = true;
  };

  scripts."run-in-frontend" = {
    exec = ''
      cd frontend/ &> /dev/null; exec "$@"
    '';
    description = "Runs a passed command in the frontend directory regardless if it is ran in the root or not";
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
    # frontend-test = {
    #   enable = true;
    #   name = "Frontend Unit Tests";
    #   entry = "run-in-frontend bun test ./src";
    #   pass_filenames = false;
    # };
    #
    # # Format javascript code
    # frontend-format = {
    #   enable = true;
    #   name = "Frontend Code Format";
    #   entry = ''sh -c "run-in-frontend prettier './src' && git add ."'';
    #   pass_filenames = false;
    # };
  };

  # Start dev server
  processes.frontend.exec = "run-in-frontend vite";

  # Reload js deps on shell enter
  enterShell = "run-in-frontend bun install";
}
