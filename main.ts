import {
  cpSync,
  existsSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";
import {
  fileURLToPath,
} from "node:url";
import {
  dirname,
  join,
} from "node:path";
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from "./vendor/makefun-game.ts";
import type {
  DossierCaps,
} from "./vendor/makefun-game.ts";

// Folder tempat file main.ts ini berada,
// dipakai sebagai patokan untuk mencari game/ dan screenshots/.
const folderRepo = dirname(
  fileURLToPath(
    import.meta.url,
  ),
);

// Folder keluaran diambil dari environment variable,
// kalau tidak diisi, jatuhnya ke /output.
const folderKeluaran = process.env.MAKEFUN_OUTPUT_DIR
  || "/output";

// Siapkan folder keluaran beserta induknya
// bila folder itu belum ada.
mkdirSync(
  folderKeluaran,
  {
    recursive: true,
  },
);

// Pindahkan seluruh isi game/ ke dalam folder keluaran.
cpSync(
  join(
    folderRepo,
    "game",
  ),
  join(
    folderKeluaran,
    "game",
  ),
  {
    recursive: true,
  },
);

// Pindahkan screenshots/ juga,
// tapi hanya bila folder itu memang ada di repo.
const folderCuplikanDiRepo = join(
  folderRepo,
  "screenshots",
);
if (
  existsSync(
    folderCuplikanDiRepo,
  )
) {
  const folderCuplikanKeluaran = join(
    folderKeluaran,
    "screenshots",
  );
  mkdirSync(
    folderCuplikanKeluaran,
    {
      recursive: true,
    },
  );
  cpSync(
    folderCuplikanDiRepo,
    folderCuplikanKeluaran,
    {
      recursive: true,
    },
  );
}

// Batas-batas yang dipakai saat dossier disusun.
const batasDossier: DossierCaps = {
  text_max_bytes: DOSSIER_MAX_BYTES,
  images_max_count: DOSSIER_MAX_IMAGES,
  image_max_bytes: 262144,
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
  index_html_max_bytes: INDEX_HTML_MAX_BYTES,
};

// Susun dossier dari folder keluaran,
// lalu tulis hasilnya ke dossier.json.
let teksDossier: string;
try {
  teksDossier = buildDossier(
    folderKeluaran,
    batasDossier,
  );
} catch (galat) {
  if (
    galat instanceof DossierError
  ) {
    console.error(
      "Gagal menyusun dossier: "
      + galat.message,
    );
    process.exit(
      1,
    );
  }
  throw galat;
}

writeFileSync(
  join(
    folderKeluaran,
    "dossier.json",
  ),
  teksDossier,
);
