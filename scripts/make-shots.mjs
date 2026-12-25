// Takes every screenshot of the site again (src/assets/shots/<lang>/*.png) with
// the program itself, in the six languages:
//   node scripts/make-shots.mjs [es,en…] [live,fx…]
// It runs a temporary copy of the program (APP_REPO/dist) whose only plugin is
// Audio, with an empty user folder and Qt "offscreen": no window opens, and no
// network address or device name can show. The other languages use copies of
// the example shows with their names translated.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.resolve(process.env.APP_REPO ?? path.join(root, '../DMXTotalControl'));
const qtPlatforms = process.env.QT_PLATFORMS ?? 'C:/msys64/mingw64/share/qt6/plugins/platforms';

const GIG = 'Bolo pequeño';
const CONCERT = 'Concierto con cabezas móviles';
const CLUB = 'Sala con playbacks';
// Where the «En el plano» button of the FX macros falls in each language
const ON_PLAN = { es: '1170,366', en: '1371,337', pt: '1374,337', fr: '1170,366', it: '1173,366', de: '1181,366' };
const SHOTS = {
	live: [GIG, '--page', '0'],
	mixer: [GIG, '--page', '0', '--mixer'],
	mappings: [GIG, '--page', '0', '--learn'],
	show: [GIG, '--page', '1'],
	outputs: [GIG, '--page', '6', '--play', '7'],
	fx: [CONCERT, '--page', '2', '--select-all', '--fx'],
	fxplan: [CONCERT, '--page', '2', '--select-all', '--fx', '--keys', (lang) => `wait:900;click:546,297;wait:300;click:${ON_PLAN[lang]};wait:700;move:1438,898`],
	program: [CONCERT, '--page', '2', '--select-all'],
	scenes: [CONCERT, '--page', '3', '--scene', '0'],
	patch: [CONCERT, '--page', '4', '--patch-view', 'plan'],
	playbacks: [CLUB, '--page', '9'],
};

// The button of the 3D visualizer link shows on a computer that has the
// visualizer, but no released version has it yet: set to false when one does.
const HIDE_CUBE = true;

const LOCALES = { es: 'es_ES', en: 'en_US', pt: 'pt_BR', fr: 'fr_FR', it: 'it_IT', de: 'de_DE' };
const ORDER = ['en', 'pt', 'fr', 'it', 'de'];
// Spanish name in the example shows: en, pt, fr, it, de. A final number stays («Canción 2»)
const NAMES = {
	'Bolo pequeño': ['Small gig', 'Show pequeno', 'Petit concert', 'Piccola serata', 'Kleiner Gig'],
	'Concierto con cabezas móviles': ['Concert with moving heads', 'Show com moving heads', 'Concert avec lyres', 'Concerto con teste mobili', 'Konzert mit Moving Heads'],
	'Sala con playbacks': ['Club with playbacks', 'Casa com playbacks', 'Salle avec playbacks', 'Locale con playback', 'Club mit Playbacks'],
	Ámbar: ['Amber', 'Âmbar', 'Ambre', 'Ambra', 'Bernstein'],
	Verde: ['Green', 'Verde', 'Vert', 'Verde', 'Grün'],
	Rojo: ['Red', 'Vermelho', 'Rouge', 'Rosso', 'Rot'],
	Azul: ['Blue', 'Azul', 'Bleu', 'Blu', 'Blau'],
	Cian: ['Cyan', 'Ciano', 'Cyan', 'Ciano', 'Cyan'],
	Blanco: ['White', 'Branco', 'Blanc', 'Bianco', 'Weiß'],
	'Blanco cálido': ['Warm white', 'Branco quente', 'Blanc chaud', 'Bianco caldo', 'Warmweiß'],
	'Azul y cálido': ['Blue & warm', 'Azul e quente', 'Bleu et chaud', 'Blu e caldo', 'Blau und warm'],
	Arcoíris: ['Rainbow', 'Arco-íris', 'Arc-en-ciel', 'Arcobaleno', 'Regenbogen'],
	Ola: ['Wave', 'Onda', 'Vague', 'Onda', 'Welle'],
	Persecución: ['Chase', 'Perseguição', 'Poursuite', 'Inseguimento', 'Lauflicht'],
	'Persecución (channels)': ['Chase (channels)', 'Perseguição (canais)', 'Poursuite (canaux)', 'Inseguimento (canali)', 'Lauflicht (Kanäle)'],
	Estrobo: ['Strobe', 'Estrobo', 'Stroboscope', 'Strobo', 'Stroboskop'],
	Estrobos: ['Strobes', 'Estrobos', 'Stroboscopes', 'Strobo', 'Stroboskope'],
	'Luz de sala': ['House lights', 'Luz da plateia', 'Lumière de salle', 'Luci di sala', 'Saallicht'],
	Humo: ['Smoke', 'Fumaça', 'Fumée', 'Fumo', 'Nebel'],
	'Máquina de humo': ['Smoke machine', 'Máquina de fumaça', 'Machine à fumée', 'Macchina del fumo', 'Nebelmaschine'],
	Grupos: ['Groups', 'Grupos', 'Groupes', 'Gruppi', 'Gruppen'],
	Generales: ['General', 'Gerais', 'Généraux', 'Generali', 'Allgemein'],
	Efectos: ['Effects', 'Efeitos', 'Effets', 'Effetti', 'Effekte'],
	Colores: ['Colors', 'Cores', 'Couleurs', 'Colori', 'Farben'],
	Página: ['Page', 'Página', 'Page', 'Pagina', 'Seite'],
	Contra: ['Back', 'Contra', 'Contre', 'Controluce', 'Hinten'],
	Contras: ['Backs', 'Contras', 'Contres', 'Controluce', 'Hinten'],
	Frontal: ['Front', 'Frontal', 'Face', 'Frontale', 'Front'],
	Frontales: ['Fronts', 'Frontais', 'Faces', 'Frontali', 'Front'],
	Cegadora: ['Blinder', 'Blinder', 'Blinder', 'Blinder', 'Blinder'],
	Cegadoras: ['Blinders', 'Blinders', 'Blinders', 'Blinder', 'Blinder'],
	Verso: ['Verse', 'Verso', 'Couplet', 'Strofa', 'Strophe'],
	Público: ['Audience', 'Público', 'Public', 'Pubblico', 'Publikum'],
	Inicio: ['Intro', 'Início', 'Début', 'Inizio', 'Anfang'],
	Final: ['Outro', 'Final', 'Final', 'Finale', 'Finale'],
	Estribillo: ['Chorus', 'Refrão', 'Refrain', 'Ritornello', 'Refrain'],
	'Estribillo (círculo en espejo)': ['Chorus (mirror circle)', 'Refrão (círculo em espelho)', 'Refrain (cercle en miroir)', 'Ritornello (cerchio a specchio)', 'Refrain (Kreis gespiegelt)'],
	'Círculo en espejo': ['Mirror circle', 'Círculo em espelho', 'Cercle en miroir', 'Cerchio a specchio', 'Kreis gespiegelt'],
	Cantante: ['Singer', 'Cantor', 'Chanteur', 'Cantante', 'Gesang'],
	Batería: ['Drums', 'Bateria', 'Batterie', 'Batteria', 'Schlagzeug'],
	Canción: ['Song', 'Música', 'Chanson', 'Canzone', 'Song'],
	Canciones: ['Songs', 'Músicas', 'Chansons', 'Canzoni', 'Songs'],
};

function translate(name, lang) {
	const [, word, number] = /^(.*?)( \d+)?$/.exec(name);
	return word in NAMES ? NAMES[word][ORDER.indexOf(lang)] + (number ?? '') : name;
}

const pick = (arg, all) => (arg ? arg.split(',') : all);
const langs = pick(process.argv[2], Object.keys(LOCALES));
const names = pick(process.argv[3], Object.keys(SHOTS));

const work = mkdtempSync(path.join(os.tmpdir(), 'dtc-shots-'));
try {
	const plugins = path.join(app, 'dist', 'Plugins');
	cpSync(path.join(app, 'dist'), path.join(work, 'app'), {
		recursive: true,
		filter: (src) => path.dirname(src) !== plugins || path.basename(src) === 'Audio',
	});
	mkdirSync(path.join(work, 'home'));
	// The path is relative because Qt cuts «configfile=C:/…» at the colon
	writeFileSync(
		path.join(work, 'offscreen.json'),
		JSON.stringify({
			synchronousWindowSystemEvents: false,
			windowFrameMargins: false,
			screens: [{ name: 'S', x: 0, y: 0, width: 2560, height: 1600, logicalDpi: 96, logicalBaseDpi: 96, dpr: 1 }],
		})
	);
	let failed = 0;
	for (const lang of langs) {
		const shows = path.join(work, 'shows', lang);
		mkdirSync(shows, { recursive: true });
		for (const name of names) {
			const [show, ...options] = SHOTS[name];
			const title = lang === 'es' ? show : translate(show, lang);
			const file = path.join(shows, `${title}.qxw`);
			if (!existsSync(file)) {
				let xml = readFileSync(path.join(app, 'dtc/examples', `${show}.qxw`), 'utf8');
				if (lang !== 'es')
					xml = xml.replace(/( Name=")([^"]*)(?=")|(<Name>)([^<]*)(?=<\/Name>)/g, (all, a, n1, b, n2) =>
						(a ?? b) + translate(n1 ?? n2, lang).replace(/&(?!\w+;)/g, '&amp;')
					);
				writeFileSync(file, xml);
			}
			const png = path.join(root, 'src/assets/shots', lang, `${name}.png`);
			rmSync(png, { force: true });
			spawnSync(
				path.join(work, 'app/dmxtotalcontrol.exe'),
				['--locale', LOCALES[lang], '--theme', 'dark', '--size', '1440x900', '--grab-after', '2600', '--keys', 'move:1438,898', '--grab', png, ...options.map((o) => (typeof o === 'function' ? o(lang) : o)), file],
				{
					cwd: work,
					timeout: 60_000,
					stdio: 'ignore',
					env: {
						...process.env,
						USERPROFILE: path.join(work, 'home'),
						QT_QPA_PLATFORM: 'offscreen:configfile=offscreen.json',
						QT_QPA_PLATFORM_PLUGIN_PATH: qtPlatforms,
						QT_QUICK_BACKEND: 'software',
					},
				}
			);
			const ok = existsSync(png);
			if (!ok) failed++;
			else if (HIDE_CUBE) {
				// Cover it with the empty bit of the top bar beside it
				const bar = await sharp(png).extract({ left: 460, top: 8, width: 32, height: 40 }).png().toBuffer();
				writeFileSync(png, await sharp(png).composite([{ input: bar, left: 423, top: 8 }]).png({ compressionLevel: 9 }).toBuffer());
			}
			console.log(`${ok ? 'ok   ' : 'FALTA'} ${lang}/${name}.png`);
		}
	}
	process.exitCode = failed ? 1 : 0;
} finally {
	rmSync(work, { recursive: true, force: true });
}
