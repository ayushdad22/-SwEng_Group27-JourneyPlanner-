{ pkgs, lib, config, inputs, ... }:

{
  packages = with pkgs; [ nil ];

  languages.python.enable = true;

  languages.javascript = {
    enable = true;
    bun.enable = true;
  };
  languages.typescript.enable = true;
}
