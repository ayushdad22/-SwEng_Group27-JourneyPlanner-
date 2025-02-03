{pkgs, ...}: let
  # Install node packages
  nodePackages = with pkgs.nodePackages; [
    prettier
  ];

  # Install system packages
  systemPackages = with pkgs; [
    # React native development dependencies
    watchman
  ];
in {
  # Load packages
  packages = systemPackages ++ nodePackages;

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
    # Run unit tests on javascript code before committing
    bun-test = {
      enable = true;
      name = "Javascript Unit Tests";
      entry = ''
        sh -c "cd frontend/ &> /dev/null; bun test ./src && git add ."
      '';
      pass_filenames = false;
    };

    # Format javascript code
    prettier = {
      enable = true;
      name = "Javascript Code Format";
      entry = ''
        sh -c 'cd frontend/ &> /dev/null; prettier ./src && git add .'
      '';
      pass_filenames = false;
    };
  };

  # Start emulator and react native build watch
  processes = {
    bun-install = {
      exec = "cd frontend &> /dev/null; bun install";
    };
    vite = {
      exec = "cd frontend &> /dev/null; vite";
      process-compose = {
        depends_on.bun-install.condition = "process_completed";
      };
    };
  };
}
