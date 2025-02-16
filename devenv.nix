{pkgs, ...}: {
  packages = with pkgs; [
    nil
    deploy-rs
  ];

  # Pre commit hooks for code quality
  pre-commit.hooks = {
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
}
