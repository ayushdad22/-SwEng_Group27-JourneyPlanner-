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

  # Produce an android virtual device for the current system
  mkAvd = systemName: "echo no | avdmanager -s create avd --force --name phone --package 'system-images;android-35;google_apis;${systemName}'";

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
    typescript-language-server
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
    # run unit tests on javascript code before committing
    bun-test = {
      enable = true;
      name = "Javascript Unit Tests";
      entry = ''
        sh -c "cd frontend/ &> /dev/null; bun test ./src && git add ."
      '';
      pass_filenames = false;
    };

    # format javascript code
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
    # Start emulator first
    emulator = {
      exec = "create-avd; emulator @phone -no-snapshot-load";
      process-compose = {
        depends_on.bun-install.condition = "process_completed";
        readiness_probe = {
          exec.command = "adb shell dumpsys window | grep Launcher";
          initial_delay_seconds = 20;
          period_seconds = 10;
          timeout_seconds = 5;
          success_threshold = 1;
          failure_threshold = 10;
        };
      };
    };
    # Once emulator has reached home screen begin react native compilation server
    react-native-dev = {
      exec = "cd frontend &> /dev/null; bunx react-native start";
      process-compose = {
        depends_on.emulator.condition = "process_healthy";
        readiness_probe = {
          http_get = {
            host = "127.0.0.1";
            scheme = "http";
            path = "/";
            port = "8081";
          };
          initial_delay_seconds = 1;
          period_seconds = 10;
          timeout_seconds = 5;
          success_threshold = 1;
          failure_threshold = 3;
        };
      };
    };
    # Once compilation server is online install the app on the emulator
    react-native-app = {
      exec = "cd frontend/ &> /dev/null; cd android && ./gradlew app:installDebug -PreadtNativeDevServerPort=8081";
      process-compose = {
        depends_on.react-native-dev.condition = "process_healthy";
      };
    };
  };

  # Create the initial AVD that's needed by the emulator
  scripts.create-avd.exec =
    if builtins.match "aarch64.*" system != null
    then mkAvd "aarch64"
    else if builtins.match "x86_64.*" system != null
    then mkAvd "x86_64"
    else throw "Unsupported architecture: ${system}";

  # Statically link aapt2
  env.GRADLE_OPTS = "-Dorg.gradle.project.android.aapt2FromMavenOverride=${androidSdk}/share/android-sdk/build-tools/35.0.0/aapt2";

  # Auto include sdk in path
  enterShell =
    # Bash
    ''
      export PATH="${androidSdk}/bin:$PATH"
      ${(builtins.readFile "${androidSdk}/nix-support/setup-hook")}

      cd frontend/ &> /dev/null;
      bun install
    '';
}
