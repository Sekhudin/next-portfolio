---
title: "Mengenal Nix: Lingkungan Pengembangan Deklaratif dan Reprodusibel"
description: "Pengenalan teknis mengenai Nix sebagai package manager, bahasa ekspresi, dan ekosistem untuk lingkungan pengembangan yang deklaratif dan reprodusibel."
publishedAt: "2026-12-19"
tags:
  - Nix
  - DevOps
  - Developer Tooling
featured: true
draft: false
---

Saat bekerja di banyak proyek sekaligus, kita sering menemui masalah klasik: kode yang berjalan mulus di satu mesin justru gagal di mesin lain karena perbedaan versi compiler, library sistem yang hilang, atau perubahan konfigurasi lokal seiring waktu. **Nix** menjawab masalah ini dengan memperlakukan package, proses build, dan lingkungan pengembangan sebagai nilai yang _immutable_ dan teridentifikasi berdasarkan hash dari spesifikasi deklaratif.

## 1. Apa Itu Nix

Pada intinya, Nix adalah **purely functional package manager** yang dirancang untuk instalasi perangkat lunak yang terisolasi dan proses build yang lebih dapat diulang (_reproducible_). Berbeda dari package manager tradisional yang memodifikasi direktori global seperti `/usr/bin` atau `/usr/lib`, Nix menempatkan setiap package pada path tersendiri di dalam Nix Store.

Karena package tidak saling menimpa di lokasi global yang sama, beberapa versi library atau runtime dapat hidup berdampingan dalam satu sistem tanpa konflik. Pembaruan dan _rollback_ juga menjadi lebih aman karena pergantian lingkungan hanya memindahkan pointer (profile atau symlink), bukan mengubah file yang sedang digunakan secara langsung.

## 2. Package Manager, Bahasa Ekspresi, dan Ekosistem

Pemula sering mendengar istilah "Nix" merujuk pada hal yang berbeda-beda. Memisahkan tiga lapisan berikut membuat ekosistemnya jauh lebih mudah dipahami:

| Lapisan                   | Fungsi                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Nix (package manager)** | Mengelola `/nix/store`, mengevaluasi proses build, menjalankan _garbage collection_, dan mengatur profile.                                 |
| **Nix (bahasa ekspresi)** | Bahasa _domain-specific_ (DSL) yang bersifat _lazy_ dan _purely functional_ untuk mendeskripsikan package, input build, serta konfigurasi. |
| **Ekosistem Nix**         | Proyek-proyek besar di atas Nix, termasuk **Nixpkgs**, **NixOS**, dan **Home Manager**.                                                    |

Bahasa ekspresi Nix tidak dikompilasi menjadi aplikasi umum seperti Rust atau Go. Tugas utamanya adalah mengevaluasi struktur data—terutama **derivation**—yang memberi tahu daemon Nix bagaimana mengambil input dan membangun output.

## 3. Nix Store

**Nix Store** (umumnya di `/nix/store`) adalah fondasi model isolasi Nix. Setiap package, source archive, skrip build, dan file konfigurasi yang dihasilkan Nix disimpan pada path dengan pola:

```text
/nix/store/<hash>-<name>-<version>
```

Nilai `<hash>` dihitung dari **input** yang memengaruhi proses build tersebut: kode sumber, versi compiler, skrip build, flag, serta seluruh dependensi transitifnya. Setelah selesai dibangun, isi path di store bersifat _immutable_ (tidak dimodifikasi).

Konsekuensi praktisnya adalah pelacakan dependensi yang presisi. Jika sebuah runtime membutuhkan versi OpenSSL tertentu, path store-nya merujuk secara eksplisit ke path OpenSSL tersebut. Menghapus environment satu proyek tidak akan merusak proyek lain yang masih membutuhkan library yang sama.

## 4. Derivations dan Cara Nix Membangun Package

**Derivation** (file `.drv`) adalah spesifikasi build tingkat rendah hasil evaluasi ekspresi Nix. Di dalamnya tercatat:

- Executable builder (sering kali Bash dengan environment standar).
- Argumen dan environment variable yang diteruskan ke builder.
- Daftar path store input yang dibutuhkan saat build.
- Arsitektur sistem target (seperti `x86_64-linux` atau `aarch64-darwin`).

Saat Nix mengevaluasi ekspresi, ia menghasilkan file `.drv` di store. Ketika Nix **merealisasikan** (membangun) derivation tersebut:

1. Nix memeriksa apakah output path sudah tersedia secara lokal atau di _binary cache_ (misalnya `cache.nixos.org`).
2. Jika belum ada, builder dijalankan di dalam **sandbox** terisolasi (pada platform yang mendukung seperti Linux) untuk mencegah akses tidak sengaja ke direktori sistem global maupun jaringan yang tidak dideklarasikan.
3. Hasil build disimpan ke `/nix/store/<hash>-<name>-<version>`.

Karena proses build hanya melihat input yang dideklarasikan, dependensi tersembunyi pada host dapat terdeteksi lebih awal alih-alih bocor diam-diam ke produksi.

## 5. Declarative Configuration

Alur kerja _imperative_ bergantung pada urutan perintah yang dijalankan dari waktu ke waktu (`install X`, `upgrade Y`, `edit konfigurasi Z`). Setelah beberapa bulan, dua mesin yang awalnya identik akan berbeda karena riwayat perintahnya tidak sama.

**Declarative configuration** mendeskripsikan _kondisi akhir yang diinginkan_ dalam bentuk file yang dapat dilacak dengan version control. Alih-alih menulis daftar langkah setup panjang di README, Anda mendeklarasikan package, versi, dan perkakas yang dibutuhkan sebuah environment. Nix kemudian menyesuaikan environment menuju kondisi tersebut.

## 6. Lingkungan Pengembangan yang Reprodusibel

Dengan Nix, setiap kontributor dapat masuk ke shell pengembangan dengan versi toolchain yang sama:

```bash
nix develop
```

Namun, penting untuk tidak menyederhanakan klaimnya secara keliru: **Nix tidak otomatis menjamin seluruh proses menjadi reprodusibel 100% dalam segala kondisi.** Reproduksibilitas tetap bergantung pada cara input dan konfigurasi dikelola:

- **Input yang tidak di-pin dapat berubah.** Merujuk ke branch atau channel yang terus bergerak tanpa mengunci revisinya membuat build hari ini dan bulan depan bisa menghasilkan versi berbeda.
- **Perilaku _impure_ tetap mungkin terjadi.** Mengakses jam sistem, file host di luar sandbox, atau jaringan eksternal saat build (misalnya pada beberapa package manager bahasa tertentu) memperkenalkan nondeterminisme.
- **Peran Flakes dan lockfile.** Reproduksibilitas meningkat jauh lebih kuat ketika seluruh input dikunci secara eksplisit, bukan bergantung pada state lokal pengguna.

Anggap Nix sebagai penyedia primitif arsitektur yang kuat untuk reproduksibilitas—isolasi, dependensi eksplisit, dan hashing input—bukan sihir yang otomatis menghapus setiap sumber nondeterminisme.

## 7. Peran `flake.nix` dan `flake.lock`

Dalam alur kerja Nix modern, **Flakes** menstandarkan cara proyek mendeklarasikan input dan mengekspos output (`packages`, `devShells`, `nixosConfigurations`, dan lainnya).

> **Catatan fitur eksperimental:** Pada rilis Nix stabil saat ini, `nix-command` dan `flakes` masih berstatus **experimental features** di manual resmi Nix. Anda perlu mengaktifkannya secara eksplisit sebelum menggunakan perintah berbasis flake.

Anda dapat mengaktifkannya sementara lewat argumen command line:

```bash
nix --extra-experimental-features 'nix-command flakes' develop
```

Atau secara permanen di `~/.config/nix/nix.conf` (single-user) atau `/etc/nix/nix.conf` (multi-user):

```ini
experimental-features = nix-command flakes
```

Berikut contoh `flake.nix` yang valid untuk mendefinisikan development shell Node.js dan TypeScript:

```nix
{
  description = "Contoh lingkungan pengembangan deklaratif";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in
    {
      devShells = forAllSystems (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        {
          default = pkgs.mkShell {
            packages = with pkgs; [
              nodejs_22
              git
            ];
          };
        });
    };
}
```

Saat pertama kali menjalankan `nix develop` atau `nix flake check`, Nix membuat file **`flake.lock`** di samping `flake.nix`. Mirip dengan peran `package-lock.json` atau `Cargo.lock`, `flake.lock` menyimpan revisi commit dan hash konten (`narHash`) yang tepat untuk setiap input (di sini, `nixpkgs`). Menyimpan keduanya ke Git memastikan seluruh tim mengevaluasi snapshot dependensi yang sama sampai ada pembaruan eksplisit melalui `nix flake update`.

## 8. Perbedaan Nix, NixOS, dan Home Manager

Ketiga alat ini saling melengkapi, dan Anda tidak harus mengadopsi semuanya sekaligus:

- **Nix** adalah package manager dan build tool dasar. Dapat dijalankan di Linux, macOS, maupun WSL di Windows.
- **NixOS** adalah distribusi Linux lengkap yang dibangun di atas Nix. Seluruh sistem operasi—kernel, layanan systemd, pengguna, firewall, dan package sistem—dikonfigurasi secara deklaratif (umumnya dimulai dari `/etc/nixos/configuration.nix`).
- **Home Manager** adalah proyek komunitas berbasis Nix untuk mengelola konfigurasi level pengguna (_dotfiles_), shell, editor, dan package pribadi secara deklaratif—baik di NixOS maupun di distribusi Linux lain dan macOS.

Banyak developer memulai hanya dengan memakai Nix untuk `devShells` di level proyek sebelum mempertimbangkan NixOS atau Home Manager.

## 9. Kelebihan dan Trade-off

**Kelebihan:**

- **Environment terisolasi tanpa konflik:** Beberapa versi toolchain dapat berdampingan tanpa mencemari direktori global.
- **Reproduksibilitas lebih kuat:** Input eksplisit dan `flake.lock` menekan masalah "berjalan di mesin saya" di tim maupun CI.
- **Upgrade dan rollback atomik:** Profile dan generasi NixOS memungkinkan Anda kembali ke kondisi sebelumnya dengan aman jika perubahan bermasalah.
- **Satu model untuk banyak kebutuhan:** Satu bahasa deklaratif dapat dipakai untuk dev shell, build CI, container, hingga konfigurasi OS penuh.

**Trade-off:**

- **Kurva belajar cukup curam:** Semantik bahasa fungsional, _lazy evaluation_, dan pesan error yang tidak biasa membutuhkan waktu adaptasi.
- **Binary prebuilt mengasumsikan path FHS:** Binary yang diunduh dari luar Nix sering tidak langsung berjalan karena Nix tidak menggunakan path standar seperti `/lib64`.
- **Konsumsi ruang disk:** Menyimpan banyak generasi dan path store memakan ruang disk lebih besar hingga Anda menjalankan _garbage collection_ (`nix-collect-garbage`).
- **Fragmentasi dokumentasi:** Keberadaan perintah lama (`nix-shell`, `nix-build`, channel) berdampingan dengan perintah modern eksperimental (`nix develop`, `nix build`, flakes) kerap membingungkan pemula.

## 10. Kesimpulan

Nix bukan sekadar package manager dengan sintaks berbeda; ia menggeser cara kita mengelola perangkat lunak menuju input eksplisit, output _immutable_, dan komposisi deklaratif. Anda tidak perlu langsung mengganti sistem operasi untuk merasakan manfaatnya. Memulai dari satu `flake.nix` dan `flake.lock` di repositori proyek adalah langkah paling praktis untuk mencoba lingkungan pengembangan yang reprodusibel dengan risiko kecil.

## Referensi Resmi

- [Halaman Unduhan Resmi Nix](https://nixos.org/download/)
- [Manual Referensi Nix (Stabil)](https://nixos.org/manual/nix/stable/)
- [Manual Referensi NixOS (Stabil)](https://nixos.org/manual/nixos/stable/)
- [Situs Resmi NixOS](https://nixos.org/)
