class JuegoMaleta extends Phaser.Scene {
    constructor() {
        super('JuegoMaleta');
        this.tiempo = 30;
        this.objetosEnMaleta = [];
        this.nivelActual = 0;
        this.puntos = 0;
        this.pausaActiva = false;
        this.prendas = [];
        
        this.destinos = [
            { nombre: 'SONORA 🌵', pedido: '¡Me voy a Hermosillo! Empaca:\nSOMBRERO, LENTES y SHORT.', prendas: ['SOMBRERO', 'LENTES', 'SHORT'] },
            { nombre: 'TOLUCA ❄️', pedido: '¡Voy a Toluca y Hace frío! Necesito:\nABRIGO, BOTAS y GORRO.', prendas: ['ABRIGO', 'BOTAS', 'GORRO'] },
            { nombre: 'CANCÚN 🌊', pedido: '¡A la playa de Cancún! Trae:\nTRAJE_BAÑO, SANDALIAS y SOMBRERO.', prendas: ['TRAJE_BAÑO', 'SANDALIAS', 'SOMBRERO'] }
        ];
    }
    preload() {
        this.load.image('fondo', 'assets/fon2.png');
        this.load.image('maleta', 'assets/maleta.png');
        this.load.image('pajarito', 'assets/pajarito.png');
        this.load.image('boton', 'assets/boton.png');

        this.load.image('GORRO', 'assets/gorro.png');
        this.load.image('LENTES', 'assets/lentes.png');
        this.load.image('SHORT', 'assets/short.png');
        this.load.image('ABRIGO', 'assets/abrigo.png');
        this.load.image('BOTAS', 'assets/botas.png');
        this.load.image('BUFANDA', 'assets/bufanda.png');
        this.load.image('TRAJE_BAÑO', 'assets/traje.png');
        this.load.image('SANDALIAS', 'assets/sandalias.png');
        this.load.image('SOMBRERO', 'assets/sombrero.png');

        this.load.image('icono_tiempo', 'assets/tiempo.png');
        this.load.image('icono_score', 'assets/scor.png');
        this.load.image('icono_pausa', 'assets/pausa.png');

        this.load.image('btn_reanudar', 'assets/reanudar.png');
        this.load.image('btn_reiniciar', 'assets/reiniciar.png');
        this.load.image('btn_reintentar', 'assets/reintentar.png');
        this.load.image('btn_volver', 'assets/volver.png'); // Asegúrate de tener esta imagen en assets
    }

    create() {
        this.tiempo = 30;
        this.puntos = 0;
        this.nivelActual = 0;
        this.pausaActiva = false;
        this.objetosEnMaleta = [];
        this.prendas = [];

        const { width, height } = this.scale;

        this.add.image(width/2, height/2, 'fondo').setDisplaySize(width, height);
        this.maleta = this.add.image(width/2, height*0.7, 'maleta').setScale(0.7).setDepth(5);

        const panelUI = this.add.graphics();
        panelUI.fillStyle(0xa2d2ff, 0.9).lineStyle(4, 0xffffff);
        panelUI.fillRoundedRect(20, 15, 450, 80, 20);

        this.add.image(70, 55, 'icono_tiempo').setScale(0.2).setDepth(100);
        this.txtTiempo = this.add.text(105, 55, '00:30', { fontSize: '28px', fill: '#b12d99', fontWeight: '900' }).setOrigin(0, 0.5).setDepth(100);

        this.add.image(240, 55, 'icono_score').setScale(0.18).setDepth(100);
        this.txtPuntos = this.add.text(285, 55, '0', { fontSize: '28px', fill: '#b12d99', fontWeight: '900' }).setOrigin(0, 0.5).setDepth(100);

        this.btnPausa = this.add.image(width - 60, 55, 'icono_pausa').setScale(0.2).setInteractive({ useHandCursor: true }).setDepth(100);
        this.btnPausa.on('pointerdown', () => this.togglePausa());

        this.pajarito = this.add.image(-100, height * 0.44, 'pajarito').setScale(0.45).setDepth(10);
        
        this.tweens.add({
            targets: this.pajarito, 
            x: width * 0.14, 
            duration: 1200, 
            ease: 'Back.easeOut',
            onComplete: () => { 
                this.decirPedido(); 
                this.iniciarReloj(); 
                this.llenarAreaPrendas();
            }
        });

        this.btnEntregar = this.add.image(width / 2, height - 70, 'boton').setScale(0.2).setInteractive({ useHandCursor: true }).setDepth(100);
        this.btnEntregar.on('pointerdown', () => {
            if (!this.pausaActiva) this.entregarMaleta();
        });
    }

    llenarAreaPrendas() {
        const { width, height } = this.scale;
        const lista = Phaser.Utils.Array.Shuffle(['GORRO', 'LENTES', 'SHORT', 'ABRIGO', 'BOTAS', 'BUFANDA', 'TRAJE_BAÑO', 'SANDALIAS', 'SOMBRERO']);
        
        lista.forEach((nombre, i) => {
            const columna = i % 3;
            const fila = Math.floor(i / 3);
            
            let finalX = (width * 0.73) + (columna * 125); 
            let finalY = (height * 0.20) + (fila * 190);

            const item = this.add.image(width + 100, finalY, nombre).setScale(0.42).setDepth(20);
            item.setInteractive(new Phaser.Geom.Circle(item.width/2, item.height/2, 85), Phaser.Geom.Circle.Contains);
            this.input.setDraggable(item);

            this.tweens.add({ targets: item, x: finalX, duration: 600, delay: i * 50, ease: 'Back.easeOut' });

            item.name = nombre;
            item.estaEmpacado = false;
            item.posOriginal = { x: finalX, y: finalY };
            this.prendas.push(item);

            item.on('dragstart', () => { item.setDepth(2000); });
            item.on('drag', (pointer, dragX, dragY) => {
                if (this.pausaActiva) return;
                item.setPosition(dragX, dragY).setScale(0.55);
            });

            item.on('dragend', () => {
                if (this.pausaActiva) return;
                if (Phaser.Math.Distance.Between(item.x, item.y, this.maleta.x, this.maleta.y) < 160) {
                    if (!item.estaEmpacado) {
                        this.objetosEnMaleta.push(item.name);
                        item.estaEmpacado = true;
                        item.setTint(0xaaaaaa);
                    }
                    this.tweens.add({ targets: item, scale: 0.35, x: this.maleta.x, y: this.maleta.y, duration: 300 });
                } else {
                    if (item.estaEmpacado) {
                        this.objetosEnMaleta = this.objetosEnMaleta.filter(obj => obj !== item.name);
                        item.estaEmpacado = false;
                        item.clearTint();
                    }
                    this.tweens.add({ targets: item, scale: 0.42, x: item.posOriginal.x, y: item.posOriginal.y, duration: 300, onComplete: () => item.setDepth(20) });
                }
            });
        });
    }

    togglePausa() {
        this.pausaActiva = !this.pausaActiva;
        const { width, height } = this.scale;
        if (this.pausaActiva) {
            if (this.relojEvento) this.relojEvento.paused = true;
            this.btnPausa.setTint(0xffaaaa);
            this.pausaContainer = this.add.container(0, 0).setDepth(3000);
            
            const bgOverlay = this.add.graphics().fillStyle(0x000000, 0.7).fillRect(0, 0, width, height);
            const txtPausa = this.add.text(width/2, height/2 - 150, 'PAUSA', { fontSize: '80px', fill: '#fff', fontWeight: 'bold' }).setOrigin(0.5);

            const btnReanudar = this.add.image(width/2, height/2, 'btn_reanudar').setInteractive({ useHandCursor: true }).setScale(0.6);
            const btnReiniciarMenu = this.add.image(width/2, height/2 + 130, 'btn_reiniciar').setInteractive({ useHandCursor: true }).setScale(0.6);
            
            // NUEVO BOTÓN VOLVER - debajo del botón reiniciar
            const btnVolver = this.add.image(width/2, height/2 + 260, 'btn_volver').setInteractive({ useHandCursor: true }).setScale(0.28);

            btnReanudar.on('pointerdown', () => this.togglePausa());
            btnReiniciarMenu.on('pointerdown', () => this.scene.restart());
            
            // Acción del botón Volver - puede ir al menú principal o a otra escena
           btnVolver.on('pointerdown', () => {
    window.location.href = 'islas.html';
});

            this.pausaContainer.add([bgOverlay, txtPausa, btnReanudar, btnReiniciarMenu, btnVolver]);
        } else {
            if (this.relojEvento) this.relojEvento.paused = false;
            this.btnPausa.clearTint();
            if (this.pausaContainer) this.pausaContainer.destroy();
        }
    }

    iniciarReloj() {
        if (this.relojEvento) this.relojEvento.remove();
        this.relojEvento = this.time.addEvent({
            delay: 1000,
            callback: () => {
                if (!this.pausaActiva) {
                    this.tiempo--;
                    this.txtTiempo.setText(`00:${this.tiempo.toString().padStart(2, '0')}`);
                    if (this.tiempo <= 0) this.mostrarResultados();
                }
            },
            loop: true
        });
    }

    decirPedido() {
        const d = this.destinos[this.nivelActual];
        if (this.burbujaCont) this.burbujaCont.destroy();
        this.burbujaCont = this.add.container(this.pajarito.x + 180, this.pajarito.y - 120);
        const bg = this.add.graphics().fillStyle(0xffffff,1).lineStyle(6,0xfec5bb);
        bg.fillRoundedRect(0,-60,450,200,30);
        const txt = this.add.text(225, 40, d.pedido, { fontSize: '26px', fill: '#000000', align: 'center', fontWeight: '900', wordWrap: { width: 400 } }).setOrigin(0.5);
        this.burbujaCont.add([bg,txt]).setScale(0).setDepth(50);
        this.tweens.add({targets:this.burbujaCont,scale:1,duration:400});
    }

    entregarMaleta() {
        const meta = this.destinos[this.nivelActual].prendas;
        const aciertos = this.objetosEnMaleta.filter(obj => meta.includes(obj));
        if (aciertos.length >= 3) {
            this.puntos += 100;
            this.nivelActual = (this.nivelActual + 1) % 3;
        } else {
            this.puntos = Math.max(0, this.puntos - 50);
            this.cameras.main.shake(200, 0.02);
        }
        this.txtPuntos.setText(this.puntos);
        this.regresarPrendasAlArmario();
        this.decirPedido();
    }

    regresarPrendasAlArmario() {
        this.prendas.forEach(item => {
            item.estaEmpacado = false;
            item.clearTint();
            this.tweens.add({ targets: item, scale: 0.42, x: item.posOriginal.x, y: item.posOriginal.y, duration: 400, onComplete: () => item.setDepth(20) });
        });
        this.objetosEnMaleta = [];
    }

    guardarPuntuacion(nuevaPuntuacion) {
        let scores = JSON.parse(localStorage.getItem('topScores')) || [];
        scores.push(nuevaPuntuacion);
        scores.sort((a, b) => b - a);
        scores = scores.slice(0, 5);
        localStorage.setItem('topScores', JSON.stringify(scores));
        return scores;
    }

    mostrarResultados() {
        if (this.relojEvento) this.relojEvento.remove();
        const { width, height } = this.scale;
        const mejoresScores = this.guardarPuntuacion(this.puntos);

        this.add.graphics().fillStyle(0x000000, 0.9).fillRect(0,0,width,height).setDepth(4000);
        
        // --- TEXTOS CENTRADOS ---
        // Título un poco arriba del centro
        this.add.text(width/2, height * 0.2, '¡FIN DEL JUEGO!', { fontSize: '54px', fill: '#fff', fontWeight: 'bold' }).setOrigin(0.5).setDepth(4001);
        
        // Puntaje actual
        this.add.text(width/2, height * 0.3, `TU PUNTAJE: ${this.puntos}`, { fontSize: '40px', fill: '#fec5bb', fontWeight: 'bold' }).setOrigin(0.5).setDepth(4001);

        // Tabla Top 5 en el centro
        this.add.text(width/2, height * 0.42, '🏆 TOP 5 MEJORES:', { fontSize: '32px', fill: '#ffff00' }).setOrigin(0.5).setDepth(4001);
        
        mejoresScores.forEach((score, index) => {
            this.add.text(width/2, (height * 0.48) + (index * 45), `${index + 1}. ${score} PTS`, { fontSize: '28px', fill: '#fff' }).setOrigin(0.5).setDepth(4001);
        });

        // BOTÓN REINTENTAR ABAJO
        const btnReiniciarFinal = this.add.image(width/2, height * 0.85, 'btn_reintentar')
            .setScale(0.4) 
            .setDepth(4001)
            .setInteractive({useHandCursor: true});

        btnReiniciarFinal.on('pointerdown', () => this.scene.restart());
    }
}

const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#333',
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: JuegoMaleta
};

new Phaser.Game(config);