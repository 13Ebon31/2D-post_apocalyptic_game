class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Создаем простой фон для загрузки
        this.add.rectangle(0, 0, GameConfig.width, GameConfig.height, 0x0a1111)
            .setOrigin(0, 0);
        
        // Текст загрузки
        this.add.text(GameConfig.width / 2, GameConfig.height / 2, 'POCKET SURVIVOR', {
            fontSize: '24px',
            fontFamily: 'Courier New',
            color: GameConfig.colors.accent,
            fontStyle: 'bold'
        }).setOrigin(0.5);
    }

    create() {
        // Переходим к основной игровой сцене
        this.scene.start('GameScene');
    }
}
