{
  description = "Development environment for Next Portfolio";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  inputs.agy-switch-src.url = "github:ZhangNy301/agy-switch";
  inputs.agy-switch-src.flake = false;

  outputs =
    { nixpkgs, agy-switch-src, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-darwin"
        "aarch64-linux"
      ];
      forEachSystem = nixpkgs.lib.genAttrs systems;
    in
    {
      devShells = forEachSystem (
        system:
        let
          pkgs = import nixpkgs { inherit system; };

          agy-switch = pkgs.stdenv.mkDerivation {
            pname = "agy-switch";
            version = "1.1.3";
            src = agy-switch-src;

            nativeBuildInputs = [ pkgs.makeWrapper ];

            installPhase = ''
              mkdir -p $out/bin
              cp bin/agy-switch $out/bin/agy-switch
              chmod +x $out/bin/agy-switch

              patchShebangs $out/bin/agy-switch
              wrapProgram $out/bin/agy-switch \
                --prefix PATH : ${
                  pkgs.lib.makeBinPath (
                    [
                      pkgs.python3
                      pkgs.curl
                    ]
                    ++ pkgs.lib.optionals pkgs.stdenv.hostPlatform.isLinux [ pkgs.libsecret ]
                  )
                }

              ln -s $out/bin/agy-switch $out/bin/asw
            '';
          };

          biomeWrapper = pkgs.writeShellScriptBin "biome-nix" ''
            set -euo pipefail

            case "$(uname -m)" in
              x86_64)
                biome_binary="$PWD/node_modules/@biomejs/cli-linux-x64/biome"
                biome_interpreter="${pkgs.glibc}/lib/ld-linux-x86-64.so.2"
                ;;
              aarch64)
                biome_binary="$PWD/node_modules/@biomejs/cli-linux-arm64/biome"
                biome_interpreter="${pkgs.glibc}/lib/ld-linux-aarch64.so.1"
                ;;
              *)
                echo "Unsupported Linux architecture for Biome: $(uname -m)" >&2
                exit 1
                ;;
            esac

            if [ ! -f "$biome_binary" ]; then
              echo "Biome is not installed. Run npm install or npm ci first." >&2
              exit 1
            fi

            expected_rpath="${pkgs.glibc}/lib:${pkgs.stdenv.cc.cc.lib}/lib"
            actual_interpreter="$(${pkgs.patchelf}/bin/patchelf --print-interpreter "$biome_binary")"
            actual_rpath="$(${pkgs.patchelf}/bin/patchelf --print-rpath "$biome_binary")"

            if [ "$actual_interpreter" != "$biome_interpreter" ] || [ "$actual_rpath" != "$expected_rpath" ]; then
              ${pkgs.patchelf}/bin/patchelf \
                --set-interpreter "$biome_interpreter" \
                --set-rpath "$expected_rpath" \
                "$biome_binary"
            fi

            exec "$biome_binary" "$@"
          '';
        in
        {
          default = pkgs.mkShell {
            packages = [
              pkgs.nodejs_26
              pkgs.git
              agy-switch
            ]
            ++ pkgs.lib.optionals pkgs.stdenv.hostPlatform.isLinux [
              pkgs.patchelf
              biomeWrapper
            ];

            shellHook = pkgs.lib.optionalString pkgs.stdenv.hostPlatform.isLinux ''
              export BIOME_BINARY="${biomeWrapper}/bin/biome-nix"
              echo "Next Portfolio development shell"
              echo "Node $(node --version) | npm $(npm --version)"
            '';
          };
        }
      );
    };
}
