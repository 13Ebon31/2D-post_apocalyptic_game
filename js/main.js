// Главный файл игры
document.addEventListener('DOMContentLoaded', function() {
    // Создаем экземпляр игры
    const game = new Phaser.Game(GameConfig.phaser);
    
    // Добавляем сцены
    game.scene.add('BootScene', BootScene);
    game.scene.add('GameScene', GameScene);
    
    // Запускаем с загрузочной сцены
    game.scene.start('BootScene');
    
    // Сохраняем ссылку на игру глобально для отладки
    window.game = game;
});
