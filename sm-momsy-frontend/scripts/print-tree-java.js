const fs = require('fs');
const path = require('path');

const ignoreFolders = ['node_modules', 'dist', '.angular', '.git', '.vscode']; // Cartelle da ignorare

function printTree(dir, prefix = '', isLast = true) {
    if (ignoreFolders.includes(path.basename(dir))) return; // Ignora le cartelle specificate

    console.log(prefix + (isLast ? '└── ' : '├── ') + path.basename(dir));

    if (fs.lstatSync(dir).isDirectory()) {
        let files = fs.readdirSync(dir).filter(f => !ignoreFolders.includes(f));
        files.forEach((file, index) => {
            let newPrefix = prefix + (isLast ? '    ' : '│   '); // Rientro grafico
            printTree(path.join(dir, file), newPrefix, index === files.length - 1);
        });
    }
}

// Avvia la stampa della struttura dalla cartella corrente
printTree('C:\\Users\\2220\\NazhaAdminTemplateWorskpace\\sm-momsy\\');