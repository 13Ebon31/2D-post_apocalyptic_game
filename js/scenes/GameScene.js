class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        // Создаем фон
        this.add.rectangle(0, 0, GameConfig.width, GameConfig.height, 0x0a1111)
            .setOrigin(0, 0);
        
        // Инициализируем UI
        this.ui = new GameUI(this);
        this.ui.create();
    }

    update() {
        // Обновление UI
        if (this.ui) {
            this.ui.update();
        }
    }
}
