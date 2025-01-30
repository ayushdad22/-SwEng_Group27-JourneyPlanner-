{
  pkgs,
  inputs,
  ...
}: let
  system = pkgs.stdenv.system;

  pythonPackages = with pkgs.python312Packages; [
    fastapi
    fastapi-cli
  ];

  androidSdk = inputs.android-nixpkgs.sdk.${system} (sdkPkgs: let
    systemImage =
      if builtins.match "aarch64.*" system != null
      then sdkPkgs.system-images-android-31-google-apis-arm64-v8a
      else if builtins.match "x86_64.*" system != null
      then sdkPkgs.system-images-android-34-google-apis-x86-64
      else throw "Missing Image for processor architecture: ${system}";
  in
    with sdkPkgs; [
      cmdline-tools-latest
      build-tools-34-0-0
      platform-tools
      platforms-android-34
      emulator
      systemImage
    ]);
in {
  packages = with pkgs;
    [
      # Android development dependencies
      watchman

      # Language servers
      nil
    ]
    ++ pythonPackages;

  languages = {
    python.enable = true;

    javascript = {
      enable = true;
      bun.enable = true;
      npm.enable = true;
    };

    typescript.enable = true;
  };

  # Create the initial AVD that's needed by the emulator
  scripts.create-avd.exec =
    if builtins.match "aarch64.*" system != null
    then "avdmanager create avd --force --name phone --package 'system-images;android-34;google_apis;aarch64'"
    else if builtins.match "x86_64.*" system != null
    then "avdmanager create avd --force --name phone --package 'system-images;android-34;google_apis;x86_64'"
    else throw "Unsupported architecture: ${system}";

  processes = {
    emulator.exec = "emulator -avd phone -skin 720x1280";
    react-native.exec = "cd ./frontend && bunx react-native start";
    fast-api.exec = "cd ./backend && fastapi dev main.py";
  };

  services.postgres = {
    enable = true;
    initialDatabases = [
      {
        name = "transport-app";
        user = "team-27";
        pass = "development123";
      }
    ];
    listen_addresses = "127.0.0.1";
  };

  enterShell = ''
    export PATH="${androidSdk}/bin:$PATH"
    ${(builtins.readFile "${androidSdk}/nix-support/setup-hook")}
  '';
}
