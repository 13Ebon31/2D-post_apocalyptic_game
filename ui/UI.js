// Класс для хранения показателей игрока
class PlayerStats {
    constructor() {
        this.health = { current: 95, max: 100 };
        this.hunger = { current: 65, max: 100 };
        this.hydration = { current: 85, max: 100 };
        this.energy = { current: 59, max: 115 };
    }

    // Восстановить здоровье
    heal(amount) {
        this.health.current = Math.min(this.health.current + amount, this.health.max);
        return true;
    }

    // Восстановить голод
    restoreHunger(amount) {
        this.hunger.current = Math.min(this.hunger.current + amount, this.hunger.max);
        return true;
    }

    // Восстановить воду
    restoreHydration(amount) {
        this.hydration.current = Math.min(this.hydration.current + amount, this.hydration.max);
        return true;
    }

    // Восстановить энергию
    restoreEnergy(amount) {
        this.energy.current = Math.min(this.energy.current + amount, this.energy.max);
        return true;
    }
}

class GameUI {
    constructor(scene) {
        this.scene = scene;
        this.uiLayer = document.getElementById('ui-layer');
        this.currentTime = '12:57';

        // Показатели игрока
        this.playerStats = new PlayerStats();

        // Инвентарь / предметы
        this.itemManager = new ItemSystem.ItemManager();
        this.inventory = new InventorySystem.Inventory(25);
        this.inventoryMechanics = new InventoryMechanics(this.inventory, this.itemManager);

        // DOM ссылки
        this.inventoryGridElement = null;
        this.equipSlotsElements = {};
        this.healthBarsRefs = {}; // Ссылки на элементы health bars
        this.equipmentPopups = {}; // Попапы для экипировки
        this.currentOpenPopup = null; // Текущий открытый попап

        // Передаем playerStats в InventoryMechanics
        this.inventoryMechanics.setPlayerStats(this.playerStats);

        // Коллбек обновления UI из механик
        this.inventoryMechanics.setInventoryChangeCallback((type, payloadA, payloadB) => {
            this.refreshInventoryGrid();
            this.refreshEquipmentPanel();
            // Обновляем health bars при использовании предметов
            if (type === 'use') {
                this.refreshHealthBars();
            }
        });
    }

    create() {
        this.createTopPanel();
        this.createAvatarSection();

        // Привязка DOM-слотов сетки к данным инвентаря
        this.hookInventoryGridSlots();

        // Тестовый лут для демонстрации
        this.seedDemoItems();
        // Для теста: добавить 2 консерв в свободный слот отдельным стаком
        this.addTestCansToNewSlot(2);
        this.refreshInventoryGrid();
        this.refreshEquipmentPanel();
    }

    createTopPanel() {
        // Создаем верхнюю панель
        const topPanel = document.createElement('div');
        topPanel.className = 'top-panel';
        topPanel.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 50px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 10px;
            background: linear-gradient(#0d1717, #071010);
            border-bottom: 2px solid ${GameConfig.colors.frame};
            z-index: 20;
        `;

        // Время
        const timeElement = document.createElement('div');
        timeElement.className = 'time';
        timeElement.textContent = this.currentTime;
        timeElement.style.cssText = `
            font-size: 20px;
            color: ${GameConfig.colors.accent};
            letter-spacing: 0.5px;
            font-family: 'Courier New', monospace;
        `;

        // Заголовок
        const titleElement = document.createElement('div');
        titleElement.className = 'title';
        titleElement.textContent = 'INVENTORY';
        titleElement.style.cssText = `
            position: absolute;
            left: 0;
            right: 0;
            text-align: center;
            font-size: 20px;
            font-weight: 700;
            color: ${GameConfig.colors.text};
            text-transform: uppercase;
            letter-spacing: 2px;
            pointer-events: none;
            font-family: 'Courier New', monospace;
        `;

        // Иконки справа
        const iconsElement = document.createElement('div');
        iconsElement.className = 'icons';
        iconsElement.style.cssText = `
            display: flex;
            gap: 8px;
            align-items: center;
        `;

        // Иконка почты
        const mailIcon = document.createElement('div');
        mailIcon.className = 'icon-box';
        mailIcon.textContent = '✉';
        mailIcon.title = 'mail';
        mailIcon.style.cssText = `
            width: 28px;
            height: 18px;
            border: 2px solid rgba(255,255,255,0.12);
            border-radius: 3px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: ${GameConfig.colors.muted};
            background: ${GameConfig.colors.slot};
        `;

        // Иконка батареи
        const batteryIcon = document.createElement('div');
        batteryIcon.className = 'icon-box';
        batteryIcon.textContent = '▮▮';
        batteryIcon.title = 'battery';
        batteryIcon.style.cssText = `
            width: 28px;
            height: 18px;
            border: 2px solid rgba(255,255,255,0.12);
            border-radius: 3px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: ${GameConfig.colors.muted};
            background: ${GameConfig.colors.slot};
        `;

        // Собираем элементы
        iconsElement.appendChild(mailIcon);
        iconsElement.appendChild(batteryIcon);
        topPanel.appendChild(timeElement);
        topPanel.appendChild(titleElement);
        topPanel.appendChild(iconsElement);

        this.uiLayer.appendChild(topPanel);
    }

    createAvatarSection() {
        // Создаем основную панель (под верхней панелью)
        const mainPanel = document.createElement('div');
        mainPanel.className = 'main-panel';
        mainPanel.style.cssText = `
            position: absolute;
            top: 50px;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(#0d1717, #071010);
            border: 6px solid ${GameConfig.colors.frame};
            border-top: none;
            border-radius: 0 0 6px 6px;
            padding: 14px;
            box-shadow: inset 0 -6px 12px rgba(0,0,0,0.5);
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;

        // Верхняя зона с аватаром и информацией
        const upperSection = document.createElement('div');
        upperSection.className = 'upper-section';
        upperSection.style.cssText = `
            display: grid;
            grid-template-columns: 1fr 140px;
            gap: 12px;
            align-items: start;
        `;

        // Левая часть: аватар и экипировка
        const avatarWrap = document.createElement('div');
        avatarWrap.className = 'avatar-wrap';
        avatarWrap.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
        `;

        // Область аватара
        const avatarArea = document.createElement('div');
        avatarArea.className = 'avatar-area';
        avatarArea.textContent = 'AVATAR';
        avatarArea.style.cssText = `
            width: 140px;
            height: 140px;
            background: linear-gradient(#173033, #0f2424);
            border: 3px solid rgba(125,220,200,0.12);
            box-shadow: inset 0 0 0 4px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            color: rgba(220,255,240,0.9);
            font-size: 26px;
            font-family: 'Courier New', monospace;
            border-radius: 6px;
        `;

        // Сетка экипировки
        const equipGrid = document.createElement('div');
        equipGrid.className = 'equip-grid';
        equipGrid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(3, 40px);
            gap: 10px;
            margin-top: 4px;
        `;

        // Создаем слоты экипировки c ключами
        const equipSlots = [
            { key: 'weapon', placeholder: '🔫' },
            { key: 'jacket', placeholder: '🧥' },
            { key: 'accessory', placeholder: '🎒' }
        ];
        equipSlots.forEach(({ key, placeholder }) => {
            const slot = document.createElement('div');
            slot.className = 'equip-slot';
            slot.dataset.equipKey = key;
            slot.textContent = placeholder;
            slot.style.cssText = `
                width: 40px;
                height: 40px;
                border: 2px solid rgba(124,220,200,0.18);
                background: ${GameConfig.colors.slot};
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 14px;
                color: ${GameConfig.colors.muted};
                border-radius: 6px;
            `;
            this.equipSlotsElements[key] = slot;
            // Обработчик для открытия попапа при клике
            this.attachPopupHandlersToEquipSlot(slot, key);
            equipGrid.appendChild(slot);
        });

        // Имя персонажа
        const charName = document.createElement('div');
        charName.className = 'char-name';
        charName.textContent = 'Aleksanenkov';
        charName.style.cssText = `
            text-align: center;
            font-size: 18px;
            margin-top: 4px;
            color: #e8fff7;
            letter-spacing: 1px;
            font-family: 'Courier New', monospace;
        `;

        // Собираем левую часть
        avatarWrap.appendChild(avatarArea);
        avatarWrap.appendChild(equipGrid);
        avatarWrap.appendChild(charName);

        // Добавляем в верхнюю секцию
        upperSection.appendChild(avatarWrap);

        // Правая часть: статистики персонажа
        const rightInfo = document.createElement('div');
        rightInfo.className = 'right-info';
        rightInfo.style.cssText = `
            display: flex;
            flex-direction: column;
            padding: 15% 0% 0% 0%;
            gap: 20px;
            align-items: stretch;
        `;

        // Создаем статистики
        const stats = [
            { label: 'WEAPON', key: 'weapon' },
            { label: 'RAD PROTECT', key: 'rad' },
            { label: 'DMG PROTECT', key: 'dmg' },
            { label: 'BACKPACK', key: 'backpack' }
        ];
        this.statsRefs = {};

        stats.forEach(stat => {
            const statBox = document.createElement('div');
            statBox.className = 'stat-box';
            statBox.style.cssText = `
                border: 2px solid rgba(255,255,255,0.06);
                padding: 3px 6px;
                border-radius: 6px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 13px;
                background: linear-gradient(#0f2020, #071110);
                font-family: 'Courier New', monospace;
            `;

            const label = document.createElement('div');
            label.textContent = stat.label;
            label.style.cssText = `
                color: ${GameConfig.colors.text};
                font-weight: 500;
            `;

            const valueSlot = document.createElement('div');
            valueSlot.className = 'small-slot';
            valueSlot.textContent = '';
            valueSlot.style.cssText = `
                padding: 5px 10px;
                border: 2px solid rgba(255,255,255,0.06);
                border-radius: 6px;
                background: ${GameConfig.colors.slot};
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                color: ${GameConfig.colors.muted};
                font-family: 'Courier New', monospace;
            `;

            statBox.appendChild(label);
            statBox.appendChild(valueSlot);
            rightInfo.appendChild(statBox);
            this.statsRefs[stat.key] = valueSlot;
        });

        // Добавляем правую часть в верхнюю секцию
        upperSection.appendChild(rightInfo);

        // Добавляем в основную панель
        mainPanel.appendChild(upperSection);

        // Мета-информация: счетчики чек, монеты, слоты (временно отключено)
        /*
        const metaRow = document.createElement('div');
        metaRow.className = 'meta-row';
        metaRow.style.cssText = `
            display: flex;
            gap: 8px;
            align-items: center;
            justify-content: center;
            margin-top: 6px;
        `;

        // Создаем мета-элементы
        const metaItems = [
            { icon: '☑', value: '5', label: 'checks' },
            { icon: '₽', value: '2,407', label: 'money' },
            { icon: '⚙', value: '81', label: 'slots1' },
            { icon: '⚙', value: '22', label: 'slots2' }
        ];

        metaItems.forEach(item => {
            const metaItem = document.createElement('div');
            metaItem.className = 'meta-item';
            metaItem.style.cssText = `
                border: 2px solid rgba(255,255,255,0.06);
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 13px;
                background: #0e1a1a;
                color: ${GameConfig.colors.muted};
                font-family: 'Courier New', monospace;
            `;

            const iconSpan = document.createElement('span');
            iconSpan.textContent = item.icon;
            iconSpan.style.cssText = `
                margin-right: 6px;
            `;

            const valueSpan = document.createElement('span');
            valueSpan.className = 'value';
            valueSpan.textContent = item.value;
            valueSpan.style.cssText = `
                color: ${GameConfig.colors.accent};
                font-weight: 700;
            `;

            metaItem.appendChild(iconSpan);
            metaItem.appendChild(valueSpan);
            metaRow.appendChild(metaItem);
        });

        // Добавляем мета-информацию в основную панель
        mainPanel.appendChild(metaRow);
        */

        // Полоски жизненных показателей
        this.createHealthBars(mainPanel);

        // Сетка инвентаря
        this.createInventoryGrid(mainPanel);

        // Нижняя навигация
        this.createBottomNavigation(mainPanel);

        this.uiLayer.appendChild(mainPanel);
    }

    createHealthBars(container) {
        // Нижняя панель с ресурсами
        const lowerRow = document.createElement('div');
        lowerRow.className = 'lower-row';
        lowerRow.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-top: 8px;
        `;

        // Контейнер для ресурсов
        const resources = document.createElement('div');
        resources.className = 'resources';
        resources.style.cssText = `
            display: flex;
            gap: 10px 40px;
            align-items: center;
            flex-wrap: wrap;
            justify-content: center;
            width: 100%;
        `;

        // Создаем полоски здоровья на основе реальных показателей
        const healthBars = [
            { 
                label: 'Health', 
                key: 'health',
                color: GameConfig.colors.danger,
                gradient: `linear-gradient(90deg, ${GameConfig.colors.danger}, #ff5252)`
            },
            { 
                label: 'Hunger', 
                key: 'hunger',
                color: '#a816eb',
                gradient: `linear-gradient(90deg, #a816eb, #8a2be2)`
            },
            { 
                label: 'Energy', 
                key: 'energy',
                color: GameConfig.colors.energy,
                gradient: `linear-gradient(90deg, ${GameConfig.colors.energy}, #ffd700)`
            },
            { 
                label: 'Hydration', 
                key: 'hydration',
                color: '#4fd1ff',
                gradient: `linear-gradient(90deg, #4fd1ff, #00bfff)`
            }
        ];

        healthBars.forEach(bar => {
            // Получаем реальные значения из playerStats
            const stats = this.playerStats[bar.key];
            const current = stats.current;
            const max = stats.max;
            const res = document.createElement('div');
            res.className = 'res';
            res.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                font-size: 12px;
                min-width: 120px;
                font-family: 'Courier New', monospace;
            `;

            const barContainer = document.createElement('div');
            barContainer.className = 'bar';
            barContainer.style.cssText = `
                width: 120px;
                height: 20px;
                border-radius: 3px;
                background: rgba(255,255,255,0.03);
                overflow: hidden;
                border: 1px solid rgba(0,0,0,0.4);
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
            `;

            const fill = document.createElement('div');
            fill.className = 'fill';
            const percentage = (current / max) * 100;
            fill.style.cssText = `
                position: absolute;
                left: 0;
                top: 0;
                height: 100%;
                width: ${percentage}%;
                background: ${bar.gradient};
                z-index: 1;
            `;

            const text = document.createElement('div');
            text.className = 'bar-text';
            text.textContent = `${bar.label} ${current}/${max}`;
            text.style.cssText = `
                position: relative;
                z-index: 2;
                font-size: 10px;
                font-weight: 700;
                color: #ffffff;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
                letter-spacing: 0.5px;
                font-family: 'Courier New', monospace;
            `;

            barContainer.appendChild(fill);
            barContainer.appendChild(text);
            res.appendChild(barContainer);
            resources.appendChild(res);

            // Сохраняем ссылки на элементы для последующего обновления
            this.healthBarsRefs[bar.key] = {
                fill: fill,
                text: text,
                container: barContainer
            };
        });

        lowerRow.appendChild(resources);
        container.appendChild(lowerRow);
    }

    // Обновить health bars на основе текущих показателей
    refreshHealthBars() {
        if (!this.healthBarsRefs) return;

        const bars = [
            { key: 'health', gradient: `linear-gradient(90deg, ${GameConfig.colors.danger}, #ff5252)` },
            { key: 'hunger', gradient: `linear-gradient(90deg, #a816eb, #8a2be2)` },
            { key: 'energy', gradient: `linear-gradient(90deg, ${GameConfig.colors.energy}, #ffd700)` },
            { key: 'hydration', gradient: `linear-gradient(90deg, #4fd1ff, #00bfff)` }
        ];

        bars.forEach(bar => {
            const ref = this.healthBarsRefs[bar.key];
            if (!ref) return;

            const stats = this.playerStats[bar.key];
            const current = stats.current;
            const max = stats.max;
            const percentage = (current / max) * 100;

            // Обновляем fill
            ref.fill.style.width = `${percentage}%`;
            ref.fill.style.background = bar.gradient;

            // Обновляем текст
            const label = bar.key.charAt(0).toUpperCase() + bar.key.slice(1);
            if (bar.key === 'hunger') {
                ref.text.textContent = `Hunger ${current}/${max}`;
            } else if (bar.key === 'energy') {
                ref.text.textContent = `Energy ${current}/${max}`;
            } else if (bar.key === 'hydration') {
                ref.text.textContent = `Hydration ${current}/${max}`;
            } else {
                ref.text.textContent = `Health ${current}/${max}`;
            }
        });
    }

    createInventoryGrid(container) {
        // Контейнер для сетки инвентаря
        const inventoryContainer = document.createElement('div');
        inventoryContainer.className = 'inventory-container';
        inventoryContainer.style.cssText = `
            margin-top: 15px;
            display: flex;
            flex-direction: column;
            align-items: center;
            height: 200px;
            overflow-y: auto;
            overflow-x: hidden;
            padding-right: 5px;
        `;

        // Сетка 5x5
        const grid = document.createElement('div');
        grid.className = 'inventory-grid';
        grid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 4px;
            width: 100%;
            max-width: 320px;
            padding-bottom: 10px;
        `;

        // Создаем 25 слотов (5x5)
        for (let i = 0; i < 25; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            slot.style.cssText = `
                width: 60px;
                height: 60px;
                background: linear-gradient(135deg, ${GameConfig.colors.slot}, #1a2626);
                border: 2px solid ${GameConfig.colors.frame};
                border-radius: 4px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.2s ease;
                position: relative;
            `;

            // События тапа/лонг-тапа для мобильного UX (без drag&drop)
            this.attachTouchHandlersToSlot(slot, i);

            grid.appendChild(slot);
        }

        inventoryContainer.appendChild(grid);
        container.appendChild(inventoryContainer);

        this.inventoryGridElement = grid;
    }

    createBottomNavigation(container) {
        // Нижняя панель навигации
        const bottomNav = document.createElement('div');
        bottomNav.className = 'bottom-navigation';
        bottomNav.style.cssText = `
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            height: 60px;
            background: linear-gradient(#0d1717, #071010);
            border-top: 2px solid ${GameConfig.colors.frame};
            display: flex;
            align-items: center;
            justify-content: space-around;
            padding: 0 10px;
            z-index: 10;
        `;

        // Кнопки навигации
        const navButtons = [
            { icon: '📋', label: 'Log', action: 'log' },
            { icon: '🎒', label: 'Bag', action: 'bag' },
            { icon: '🗺️', label: 'Map', action: 'map' },
            { icon: '⚡', label: 'Skills', action: 'skills' },
            { icon: '⚙️', label: 'Settings', action: 'settings' },
            { icon: '🛒', label: 'Shop', action: 'shop' },
            { icon: '👤', label: 'Profile', action: 'profile' },
            { icon: '📖', label: 'HandBk', action: 'handbook' }
        ];

        navButtons.forEach(button => {
            const navButton = document.createElement('div');
            navButton.className = 'nav-button';
            navButton.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 8px 4px;
                cursor: pointer;
                border-radius: 4px;
                transition: all 0.2s ease;
                min-width: 40px;
            `;

            const icon = document.createElement('div');
            icon.className = 'nav-icon';
            icon.textContent = button.icon;
            icon.style.cssText = `
                font-size: 18px;
                margin-bottom: 2px;
            `;

            const label = document.createElement('div');
            label.className = 'nav-label';
            label.textContent = button.label;
            label.style.cssText = `
                font-size: 8px;
                color: ${GameConfig.colors.muted};
                font-family: 'Courier New', monospace;
                text-align: center;
                line-height: 1;
            `;

            // Hover эффект
            navButton.addEventListener('mouseenter', () => {
                navButton.style.background = 'rgba(123, 227, 192, 0.1)';
                navButton.style.transform = 'scale(1.1)';
                label.style.color = GameConfig.colors.accent;
            });

            navButton.addEventListener('mouseleave', () => {
                navButton.style.background = 'transparent';
                navButton.style.transform = 'scale(1)';
                label.style.color = GameConfig.colors.muted;
            });

            // Клик обработчик
            navButton.addEventListener('click', () => {
                console.log(`Clicked: ${button.action}`);
                // Здесь будет логика для каждой кнопки
            });

            navButton.appendChild(icon);
            navButton.appendChild(label);
            bottomNav.appendChild(navButton);
        });

        container.appendChild(bottomNav);
    }

    update() {
        // Обновление времени каждую секунду
        const now = new Date();
        const timeString = now.toLocaleTimeString('ru-RU', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        const timeElement = this.uiLayer.querySelector('.time');
        if (timeElement && timeElement.textContent !== timeString) {
            timeElement.textContent = timeString;
        }
    }

    // ===== Инвентарь: связка DOM и данных =====
    hookInventoryGridSlots() {
        if (!this.inventoryGridElement) return;
        const slots = Array.from(this.inventoryGridElement.children);
        slots.forEach((el, index) => {
            this.inventory.slots[index].setElement(el);
        });
    }

    refreshInventoryGrid() {
        this.inventory.slots.forEach(slot => slot.updateDisplay());
    }

    refreshEquipmentPanel() {
        // Обновляем иконки на слотах экипировки
        const eq = this.inventory.equipment;
        const setSlot = (key, item, placeholder) => {
            const el = this.equipSlotsElements[key];
            if (!el) return;
            el.innerHTML = '';
            if (item) {
                const icon = document.createElement('div');
                icon.textContent = item.icon;
                icon.style.fontSize = '18px';
                el.appendChild(icon);
                el.style.borderColor = item.getRarityColor();
            } else {
                el.textContent = placeholder;
                el.style.borderColor = 'rgba(124,220,200,0.18)';
            }
        };

        // Отображаем основные предметы в кнопках
        setSlot('weapon', eq.weapon, '🔫');
        setSlot('jacket', eq.helmet || eq.vest || eq.jacket, '🧥');
        // аксессуаров может быть несколько, упрощенно отображаем один
        setSlot('accessory', eq.backpack || eq.radio || eq.accessory1 || eq.accessory2, '🎒');
        
        // Обновляем попапы, если они открыты
        if (this.currentOpenPopup && this.equipmentPopups[this.currentOpenPopup]) {
            this.refreshEquipmentPopup(this.currentOpenPopup);
        }

        // Обновляем статистики - ВАЖНО: пересчитываем каждый раз при вызове
        const stats = this.inventory.getEquipmentStats();
        if (this.statsRefs) {
            if (this.statsRefs.weapon) this.statsRefs.weapon.textContent = `${stats.damage}`;
            if (this.statsRefs.rad) this.statsRefs.rad.textContent = `${stats.radProtection}`;
            if (this.statsRefs.dmg) this.statsRefs.dmg.textContent = `${stats.protection}`;
            // Подсчитываем занятые слоты
            const occupiedSlots = this.inventory.slots.filter(slot => !slot.isEmpty()).length;
            const baseSlots = this.inventory.slots.length;
            const maxSlots = baseSlots + (stats.inventorySlots || 0);
            if (this.statsRefs.backpack) {
                this.statsRefs.backpack.textContent = `${occupiedSlots}/${maxSlots}`;
            }
        }
    }

    seedDemoItems() {
        const itemsToAdd = [
            ['pistol_1', 1],
            ['helmet_1', 1],
            ['medkit_1', 3],
            ['food_1', 5],
            ['backpack_1', 1]
        ];
        itemsToAdd.forEach(([id, qty]) => {
            this.inventoryMechanics.addItemToInventory(id, qty);
        });
        this.refreshInventoryGrid();
    }

    addTestCansToNewSlot(quantity = 2) {
        const item = this.itemManager.createItem('food_1');
        if (!item) return;
        // ищем первый пустой слот и кладем 2 шт как отдельный стак
        for (let i = 0; i < this.inventory.slots.length; i++) {
            const slot = this.inventory.slots[i];
            if (slot.isEmpty()) {
                slot.addItem(item, quantity);
                break;
            }
        }
        this.refreshInventoryGrid();
    }

    attachTouchHandlersToSlot(slotElement, slotIndex) {
        let touchStartTime = 0;
        let longTapFired = false;
        const longTapThresholdMs = 400;

        // Реализуем одинарный и двойной тап через таймер
        let tapTimeoutId = null;
        const doubleTapDelayMs = 220;

        const onSingleTap = () => {
            if (this.inventoryMechanics.hasSelectedItem()) {
                this.inventoryMechanics.placeItem(slotIndex);
            } else {
                this.inventoryMechanics.selectItem(slotIndex);
            }
            this.refreshInventoryGrid();
        };

        const onDoubleTap = () => {
            // Двойной тап — экипировать предмет, если он экипируемый
            const slot = this.inventory.slots[slotIndex];
            if (!slot.isEmpty() && slot.item.isEquippable()) {
                // Пытаемся экипировать предмет
                const success = this.inventoryMechanics.equipItem(slotIndex);
                if (success) {
                    this.refreshInventoryGrid();
                    this.refreshEquipmentPanel();
                    // Обновляем попап, если он открыт
                    if (this.currentOpenPopup && this.equipmentPopups[this.currentOpenPopup]) {
                        this.refreshEquipmentPopup(this.currentOpenPopup);
                    }
                }
            } else if (this.inventoryMechanics.hasSelectedItem()) {
                this.inventoryMechanics.placeOne(slotIndex);
                this.refreshInventoryGrid();
            } else {
                this.inventoryMechanics.selectOne(slotIndex);
                this.refreshInventoryGrid();
            }
        };

        const onLongTap = () => {
            // Долгий тап: использовать (если consumable) иначе экипировать
            const used = this.inventoryMechanics.useItem(slotIndex);
            if (!used) this.inventoryMechanics.equipItem(slotIndex);
            this.refreshInventoryGrid();
            this.refreshEquipmentPanel();
        };

        const handlePointerDown = () => {
            touchStartTime = Date.now();
            longTapFired = false;
            slotElement.style.borderColor = GameConfig.colors.accent;
            // Таймер для лонг-тапа
            setTimeout(() => {
                if (touchStartTime && Date.now() - touchStartTime >= longTapThresholdMs && !longTapFired) {
                    longTapFired = true;
                    onLongTap();
                }
            }, longTapThresholdMs + 10);
        };

        const handlePointerUp = () => {
            const duration = Date.now() - touchStartTime;
            slotElement.style.borderColor = GameConfig.colors.frame;
            touchStartTime = 0;
            if (!longTapFired && duration < longTapThresholdMs) {
                // Определяем одинарный vs двойной тап
                if (tapTimeoutId) {
                    clearTimeout(tapTimeoutId);
                    tapTimeoutId = null;
                    onDoubleTap();
                } else {
                    tapTimeoutId = setTimeout(() => {
                        onSingleTap();
                        tapTimeoutId = null;
                    }, doubleTapDelayMs);
                }
            }
        };

        // Мобильные/мышь
        slotElement.addEventListener('pointerdown', handlePointerDown);
        slotElement.addEventListener('pointerup', handlePointerUp);
        slotElement.addEventListener('pointercancel', () => { touchStartTime = 0; longTapFired = false; });
        slotElement.addEventListener('pointerleave', () => { /* не сбрасываем выбор, только стиль */ });
    }

    attachTouchHandlersToEquipSlot(slotElement, equipKey) {
        // Долгий тап по слоту экипировки — снять предмет
        let touchStartTime = 0;
        let longTapFired = false;
        const longTapThresholdMs = 400;

        const onLongTap = () => {
            this.inventoryMechanics.unequipItem(equipKey);
            this.refreshEquipmentPanel();
            this.refreshInventoryGrid();
        };

        const handlePointerDown = () => {
            touchStartTime = Date.now();
            longTapFired = false;
            setTimeout(() => {
                if (touchStartTime && Date.now() - touchStartTime >= longTapThresholdMs && !longTapFired) {
                    longTapFired = true;
                    onLongTap();
                }
            }, longTapThresholdMs + 10);
        };

        const handlePointerUp = () => {
            const duration = Date.now() - touchStartTime;
            touchStartTime = 0;
            if (!longTapFired && duration < longTapThresholdMs) {
                // короткий тап по экипу пока ничего не делает
            }
        };

        slotElement.addEventListener('pointerdown', handlePointerDown);
        slotElement.addEventListener('pointerup', handlePointerUp);
        slotElement.addEventListener('pointercancel', () => { touchStartTime = 0; longTapFired = false; });
    }

    // Обработчик для открытия попапа при клике на кнопку экипировки
    attachPopupHandlersToEquipSlot(slotElement, equipKey) {
        slotElement.style.cursor = 'pointer';
        
        // Обработчик клика - открываем попап
        slotElement.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openEquipmentPopup(equipKey);
        });

        // Долгий тап - снять предмет (если есть)
        let touchStartTime = 0;
        let longTapFired = false;
        const longTapThresholdMs = 400;

        const onLongTap = () => {
            // Определяем какой слот нужно снять в зависимости от категории
            if (equipKey === 'weapon') {
                this.inventoryMechanics.unequipItem('weapon');
            } else if (equipKey === 'jacket') {
                // Можно снять любой предмет одежды
                this.inventoryMechanics.unequipItem('helmet');
            } else if (equipKey === 'accessory') {
                this.inventoryMechanics.unequipItem('backpack');
            }
            this.refreshEquipmentPanel();
            this.refreshInventoryGrid();
        };

        const handlePointerDown = () => {
            touchStartTime = Date.now();
            longTapFired = false;
            setTimeout(() => {
                if (touchStartTime && Date.now() - touchStartTime >= longTapThresholdMs && !longTapFired) {
                    longTapFired = true;
                    onLongTap();
                }
            }, longTapThresholdMs + 10);
        };

        const handlePointerUp = () => {
            const duration = Date.now() - touchStartTime;
            touchStartTime = 0;
            if (!longTapFired && duration < longTapThresholdMs) {
                // Короткий тап открывает попап (обрабатывается через click)
            }
        };

        slotElement.addEventListener('pointerdown', handlePointerDown);
        slotElement.addEventListener('pointerup', handlePointerUp);
        slotElement.addEventListener('pointercancel', () => { touchStartTime = 0; longTapFired = false; });
    }

    // Открыть попап экипировки
    openEquipmentPopup(category) {
        // Закрываем текущий попап, если открыт другой
        if (this.currentOpenPopup && this.currentOpenPopup !== category) {
            this.closeEquipmentPopup(this.currentOpenPopup);
        }

        // Если тот же попап - закрываем его
        if (this.currentOpenPopup === category) {
            this.closeEquipmentPopup(category);
            return;
        }

        // Создаем попап, если его еще нет
        if (!this.equipmentPopups[category]) {
            this.createEquipmentPopup(category);
        }

        // Показываем попап
        const popup = this.equipmentPopups[category];
        if (popup) {
            popup.style.display = 'flex';
            this.currentOpenPopup = category;
        }
    }

    // Закрыть попап экипировки
    closeEquipmentPopup(category) {
        const popup = this.equipmentPopups[category];
        if (popup) {
            popup.style.display = 'none';
            if (this.currentOpenPopup === category) {
                this.currentOpenPopup = null;
            }
        }
    }

    // Создать попап для категории экипировки
    createEquipmentPopup(category) {
        const popup = document.createElement('div');
        popup.className = `equipment-popup equipment-popup-${category}`;
        popup.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(#0d1717, #071010);
            border: 3px solid ${GameConfig.colors.frame};
            border-radius: 8px;
            padding: 20px;
            z-index: 1000;
            display: none;
            flex-direction: column;
            gap: 15px;
            min-width: 300px;
            max-width: 400px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.8);
        `;

        // Заголовок попапа
        const title = document.createElement('div');
        title.style.cssText = `
            font-size: 18px;
            font-weight: 700;
            color: ${GameConfig.colors.accent};
            text-align: center;
            margin-bottom: 10px;
            font-family: 'Courier New', monospace;
            text-transform: uppercase;
            letter-spacing: 2px;
        `;
        
        // Сетка слотов
        const slotsGrid = document.createElement('div');
        slotsGrid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
        `;

        // Определяем слоты для каждой категории
        let slotsConfig = [];
        if (category === 'weapon') {
            title.textContent = 'Оружие';
            slotsConfig = [
                { key: 'weapon', label: 'Оружие', placeholder: '🔫' },
                { key: 'weapon_barrel', label: 'Дуло', placeholder: '🔧' },
                { key: 'weapon_sight', label: 'Прицел', placeholder: '🎯' },
                { key: 'weapon_stock', label: 'Приклад', placeholder: '📐' }
            ];
        } else if (category === 'jacket') {
            title.textContent = 'Одежда';
            slotsConfig = [
                { key: 'helmet', label: 'Шапка', placeholder: '🪖' },
                { key: 'torso', label: 'Торс', placeholder: '👕' },
                { key: 'vest', label: 'Бронежилет', placeholder: '🦺' },
                { key: 'pants', label: 'Штаны', placeholder: '👖' },
                { key: 'boots', label: 'Сапоги', placeholder: '👢' }
            ];
            slotsGrid.style.gridTemplateColumns = 'repeat(2, 1fr)';
        } else if (category === 'accessory') {
            title.textContent = 'Рюкзак';
            slotsConfig = [
                { key: 'backpack', label: 'Рюкзак', placeholder: '🎒' },
                { key: 'pouches', label: 'Подсумки', placeholder: '💼' },
                { key: 'radio', label: 'Радио', placeholder: '📻' }
            ];
        }

        // Создаем слоты
        slotsConfig.forEach(({ key, label, placeholder }) => {
            const slotContainer = document.createElement('div');
            slotContainer.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 5px;
            `;

            const labelEl = document.createElement('div');
            labelEl.textContent = label;
            labelEl.style.cssText = `
                font-size: 11px;
                color: ${GameConfig.colors.muted};
                font-family: 'Courier New', monospace;
            `;

            const slot = document.createElement('div');
            slot.className = 'equipment-popup-slot';
            slot.dataset.equipSlot = key;
            slot.style.cssText = `
                width: 60px;
                height: 60px;
                border: 2px solid rgba(124,220,200,0.18);
                background: ${GameConfig.colors.slot};
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 20px;
                color: ${GameConfig.colors.muted};
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s ease;
            `;

            // Показываем предмет, если он экипирован
            const item = this.inventory.equipment[key];
            if (item) {
                slot.textContent = item.icon;
                slot.style.borderColor = item.getRarityColor();
            } else {
                slot.textContent = placeholder;
            }

            // Обработчик для экипировки предмета (двойной клик)
            let clickTimeout = null;
            slot.addEventListener('click', (e) => {
                e.stopPropagation();
                if (clickTimeout) {
                    clearTimeout(clickTimeout);
                    clickTimeout = null;
                    // Двойной клик - экипировать предмет из инвентаря
                    this.equipItemToSlotFromInventory(key);
                } else {
                    clickTimeout = setTimeout(() => {
                        clickTimeout = null;
                        // Одинарный клик - снять предмет, если есть
                        if (item) {
                            this.inventoryMechanics.unequipItem(key);
                            this.refreshEquipmentPanel();
                            this.refreshInventoryGrid();
                            this.refreshEquipmentPopup(category);
                        }
                    }, 300);
                }
            });

            slotContainer.appendChild(labelEl);
            slotContainer.appendChild(slot);
            slotsGrid.appendChild(slotContainer);
        });

        // Кнопка закрытия
        const closeBtn = document.createElement('div');
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: ${GameConfig.colors.muted};
            font-size: 18px;
            border-radius: 4px;
            transition: all 0.2s ease;
        `;
        closeBtn.addEventListener('mouseenter', () => {
            closeBtn.style.background = 'rgba(255,255,255,0.1)';
            closeBtn.style.color = GameConfig.colors.accent;
        });
        closeBtn.addEventListener('mouseleave', () => {
            closeBtn.style.background = 'transparent';
            closeBtn.style.color = GameConfig.colors.muted;
        });
        closeBtn.addEventListener('click', () => {
            this.closeEquipmentPopup(category);
        });

        popup.appendChild(closeBtn);
        popup.appendChild(title);
        popup.appendChild(slotsGrid);

        // Закрытие при клике вне попапа
        popup.addEventListener('click', (e) => {
            if (e.target === popup) {
                this.closeEquipmentPopup(category);
            }
        });

        this.uiLayer.appendChild(popup);
        this.equipmentPopups[category] = popup;
    }

    // Экипировать предмет из инвентаря в слот попапа
    equipItemToSlotFromInventory(targetSlot) {
        // Ищем первый подходящий предмет в инвентаре
        for (let i = 0; i < this.inventory.slots.length; i++) {
            const slot = this.inventory.slots[i];
            if (!slot.isEmpty() && slot.item.isEquippable()) {
                // Проверяем, подходит ли предмет для этого слота
                if (this.canEquipToSlot(slot.item, targetSlot)) {
                    // Если предмет уже экипирован в другой слот, сначала снимаем его
                    const currentEquipSlot = slot.item.getEquipSlot();
                    if (currentEquipSlot && this.inventory.equipment[currentEquipSlot] === slot.item) {
                        this.inventoryMechanics.unequipItem(currentEquipSlot);
                    }
                    
                    // Экипируем предмет - он сам определит правильный слот через getEquipSlot()
                    // Но если нужен конкретный слот, нужно напрямую экипировать
                    if (targetSlot === slot.item.getEquipSlot() || this.canEquipToSlot(slot.item, targetSlot)) {
                        // Используем прямой метод экипировки в нужный слот
                        const success = this.equipItemDirectlyToSlot(i, targetSlot);
                        if (success) {
                            this.refreshEquipmentPanel();
                            this.refreshInventoryGrid();
                            // Обновляем попап, если он открыт
                            if (this.currentOpenPopup && this.equipmentPopups[this.currentOpenPopup]) {
                                this.refreshEquipmentPopup(this.currentOpenPopup);
                            }
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    // Экипировать предмет напрямую в указанный слот
    equipItemDirectlyToSlot(slotIndex, targetEquipSlot) {
        const slot = this.inventory.slots[slotIndex];
        if (slot.isEmpty() || !slot.item.isEquippable()) return false;

        // Сохраняем ссылку на предмет до удаления
        const itemToEquip = slot.item;

        // Проверяем, подходит ли предмет для этого слота
        if (!this.canEquipToSlot(itemToEquip, targetEquipSlot)) {
            return false;
        }

        // Снимаем текущую экипировку в целевом слоте (если есть место в инвентаре)
        if (this.inventory.equipment[targetEquipSlot]) {
            const prevItem = this.inventory.equipment[targetEquipSlot];
            if (!this.inventory.addItem(prevItem, 1)) {
                return false; // нет места вернуть старый предмет
            }
            this.inventory.equipment[targetEquipSlot] = null;
        }

        // Экипируем новый предмет
        this.inventory.equipment[targetEquipSlot] = itemToEquip;
        slot.removeItem(1);

        // Уведомляем UI об изменении
        if (this.inventoryMechanics.onInventoryChange) {
            this.inventoryMechanics.onInventoryChange('equip', slotIndex, itemToEquip);
        }

        return true;
    }

    // Проверить, можно ли экипировать предмет в слот
    canEquipToSlot(item, targetSlot) {
        // Получаем рекомендуемый слот для предмета
        const itemEquipSlot = item.getEquipSlot();
        
        // Прямое совпадение
        if (itemEquipSlot === targetSlot) {
            return true;
        }
        
        // Специальные проверки для разных категорий
        // Оружие и обвесы
        if (targetSlot === 'weapon' && item.type === 'weapon') {
            return true;
        }
        if (targetSlot.startsWith('weapon_') && item.type === 'weapon') {
            // Обвесы оружия - пока разрешаем любому оружию
            return true;
        }
        
        // Одежда
        if (targetSlot === 'helmet' && item.subType === 'helmet') {
            return true;
        }
        if (targetSlot === 'vest' && item.subType === 'vest') {
            return true;
        }
        if (targetSlot === 'pants' && item.subType === 'pants') {
            return true;
        }
        if (targetSlot === 'boots' && item.subType === 'boots') {
            return true;
        }
        if (targetSlot === 'torso' && (item.subType === 'jacket' || item.subType === 'vest')) {
            return true;
        }
        
        // Аксессуары
        if (targetSlot === 'backpack' && item.subType === 'backpack') {
            return true;
        }
        if (targetSlot === 'radio' && item.subType === 'radio') {
            return true;
        }
        if (targetSlot === 'pouches' && item.subType === 'pouch') {
            return true;
        }
        
        return false;
    }

    // Обновить popup экипировки
    refreshEquipmentPopup(category) {
        const popup = this.equipmentPopups[category];
        if (!popup) return;

        // Обновляем все слоты в popup
        const slots = popup.querySelectorAll('.equipment-popup-slot');
        slots.forEach(slotEl => {
            const slotKey = slotEl.dataset.equipSlot;
            const item = this.inventory.equipment[slotKey];
            
            if (item) {
                slotEl.textContent = item.icon;
                slotEl.style.borderColor = item.getRarityColor();
            } else {
                // Восстанавливаем placeholder
                const label = slotEl.parentElement.querySelector('div').textContent;
                let placeholder = '📦';
                if (label === 'Оружие') placeholder = '🔫';
                else if (label === 'Дуло') placeholder = '🔧';
                else if (label === 'Прицел') placeholder = '🎯';
                else if (label === 'Приклад') placeholder = '📐';
                else if (label === 'Шапка') placeholder = '🪖';
                else if (label === 'Торс') placeholder = '👕';
                else if (label === 'Бронежилет') placeholder = '🦺';
                else if (label === 'Штаны') placeholder = '👖';
                else if (label === 'Сапоги') placeholder = '👢';
                else if (label === 'Рюкзак') placeholder = '🎒';
                else if (label === 'Подсумки') placeholder = '💼';
                else if (label === 'Радио') placeholder = '📻';
                
                slotEl.textContent = placeholder;
                slotEl.style.borderColor = 'rgba(124,220,200,0.18)';
            }
        });
    }
}
