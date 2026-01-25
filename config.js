// Конфигурация игры
const GameConfig = {
    // Размеры игры
    width: 375,
    height: 667,
    
    // Цветовая схема (как в макете)
    colors: {
        bg: '#111',
        panel: '#122326',
        frame: '#2f4b4b',
        slot: '#1a2626',
        accent: '#7be3c0',
        accent2: '#ffd24a',
        danger: '#ff7b7b',
        energy: '#f2c94c',
        hunger: '#c12ed4',
        water: '#6bd6ff',
        muted: '#98a6a6',
        text: '#dff7f0'
    },
    
    // Настройки Phaser
    phaser: {
        type: Phaser.AUTO,
        width: 375,
        height: 667,
        parent: 'game-container',
        backgroundColor: '#0a1111',
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        pixelArt: true,
        roundPixels: true,
        physics: {
            default: 'arcade',
            arcade: {
                gravity: { y: 0 },
                debug: false
            }
        }
    }
};
