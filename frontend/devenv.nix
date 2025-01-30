{
  pkgs,
  inputs,
  ...
}: let
  # Read current system
  system = pkgs.stdenv.system;

  # Produce the android development sdk for the current system
  androidSdk = inputs.android-nixpkgs.sdk.${system} (sdkPkgs: let
    systemImage =
      if builtins.match "aarch64.*" system != null
      then sdkPkgs.system-images-android-35-google-apis-arm64-v8a
      else if builtins.match "x86_64.*" system != null
      then sdkPkgs.system-images-android-35-google-apis-x86-64
      else throw "Missing Image for processor architecture: ${system}";
  in
    with sdkPkgs; [
      cmdline-tools-latest
      build-tools-35-0-0
      platform-tools
      platforms-android-35
      emulator
      ndk-27-1-12297006
      cmake-3-22-1
      systemImage
    ]);

  # Install node packages
  nodePackages = with pkgs.nodePackages; [
    prettier
  ];

  # Install system packages
  systemPackages = with pkgs; [
    # Android development dependencies
    jdk17
    watchman
    aapt

    # Language servers
    nil
    typescript-language-server
  ];
in {
  env.GRADLE_OPTS = "-Dorg.gradle.project.android.aapt2FromMavenOverride=${androidSdk}/share/android-sdk/build-tools/35.0.0/aapt2";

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
    # run unit tests on python code before committing
    bun-test = {
      enable = true;
      name = "Javascript Unit Tests";
      entry = ''
        sh -c "bun test ./src && git add ."
      '';
      pass_filenames = false;
    };

    # format javascript code
    prettier = {
      enable = true;
      name = "Javascript Code Format";
      entry = ''
        sh -c 'prettier $DEVENV_ROOT/src && git add .'
      '';
      pass_filenames = false;
    };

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

  # Create the initial AVD that's needed by the emulator
  scripts.create-avd.exec =
    if builtins.match "aarch64.*" system != null
    then "echo no | avdmanager -s create avd --force --name phone --package 'system-images;android-35;google_apis;aarch64'"
    else if builtins.match "x86_64.*" system != null
    then "echo no | avdmanager -s create avd --force --name phone --package 'system-images;android-35;google_apis;x86_64'"
    else throw "Unsupported architecture: ${system}";

  # Start emulator and react native build watch
  processes = {
    react-native = {
      exec = "bunx react-native start";
      process-compose = {
        readiness_probe = {
          http_get = {
            host = "127.0.0.1";
            scheme = "http";
            path = "/";
            port = "8081";
          };
          initial_delay_seconds = 5;
          period_seconds = 10;
          timeout_seconds = 5;
          success_threshold = 1;
          failure_threshold = 3;
        };
      };
    };
    app-emulator = {
      exec = "bunx react-native run-android";
      process-compose = {
        depends_on.react-native.condition = "process_healthy";
      };
    };
  };

  # Auto load avd on shell start
  enterShell =
    # Bash
    ''
      export PATH="${androidSdk}/bin:$PATH"
      ${(builtins.readFile "${androidSdk}/nix-support/setup-hook")}

      echo "Creating emulator avd..."
      create-avd

      echo "Successfully autocreated avd"
    '';
}
