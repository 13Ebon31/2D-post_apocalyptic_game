// Система инвентаря

class InventorySlot {
    constructor(index) {
        this.index = index;
        this.item = null;
        this.quantity = 0;
        this.element = null;
    }

    // Проверить, пуст ли слот
    isEmpty() {
        return this.item === null || this.quantity === 0;
    }

    // Добавить предмет в слот
    addItem(item, quantity = 1) {
        if (quantity <= 0) return 0;
        if (this.isEmpty()) {
            this.item = item;
            const canAdd = item.stackable ? Math.min(item.maxStack, quantity) : 1;
            this.quantity = canAdd;
            this.updateDisplay();
            return canAdd; // возвращаем сколько реально добавили
        } else if (this.item.id === item.id && this.item.stackable) {
            const freeSpace = Math.max(0, this.item.maxStack - this.quantity);
            const toAdd = Math.min(freeSpace, quantity);
            if (toAdd > 0) {
                this.quantity += toAdd;
                this.updateDisplay();
                return toAdd;
            }
        }
        return 0;
    }

    // Удалить предмет из слота
    removeItem(quantity = 1) {
        if (this.isEmpty()) return false;
        
        if (this.quantity <= quantity) {
            const removed = this.quantity;
            this.item = null;
            this.quantity = 0;
            this.updateDisplay();
            return removed;
        } else {
            this.quantity -= quantity;
            this.updateDisplay();
            return quantity;
        }
    }

    // Очистить слот
    clear() {
        this.item = null;
        this.quantity = 0;
        this.updateDisplay();
    }

    // Обновить отображение слота
    updateDisplay() {
        if (!this.element) return;

        if (this.isEmpty()) {
            this.element.innerHTML = '';
            this.element.style.background = `linear-gradient(135deg, ${GameConfig.colors.slot}, #1a2626)`;
            this.element.style.borderColor = GameConfig.colors.frame;
        } else {
            // Создаем иконку предмета
            const icon = document.createElement('div');
            icon.className = 'item-icon';
            icon.textContent = this.item.icon;
            icon.style.cssText = `
                font-size: 24px;
                margin-bottom: 2px;
            `;

            // Создаем количество (если больше 1)
            const quantity = document.createElement('div');
            quantity.className = 'item-quantity';
            quantity.textContent = this.quantity > 1 ? this.quantity : '';
            quantity.style.cssText = `
                position: absolute;
                bottom: 2px;
                right: 2px;
                font-size: 10px;
                color: white;
                background: rgba(0,0,0,0.7);
                padding: 1px 3px;
                border-radius: 2px;
                font-weight: bold;
            `;

            // Создаем точки редкости
            const rarityDots = document.createElement('div');
            rarityDots.className = 'rarity-dots';
            rarityDots.style.cssText = `
                position: absolute;
                top: 2px;
                left: 2px;
                display: flex;
                gap: 1px;
            `;

            const rarityPoints = this.item.getRarityPoints();
            for (let i = 0; i < rarityPoints; i++) {
                const dot = document.createElement('div');
                dot.style.cssText = `
                    width: 3px;
                    height: 3px;
                    background: ${this.item.getRarityColor()};
                    border-radius: 50%;
                `;
                rarityDots.appendChild(dot);
            }

            // Очищаем и добавляем новые элементы
            this.element.innerHTML = '';
            this.element.appendChild(icon);
            this.element.appendChild(quantity);
            this.element.appendChild(rarityDots);

            // Устанавливаем цвет границы в зависимости от редкости
            this.element.style.borderColor = this.item.getRarityColor();
        }
    }

    // Установить DOM элемент
    setElement(element) {
        this.element = element;
        this.updateDisplay();
    }
}

class Inventory {
    constructor(size = 25) {
        this.size = size;
        this.slots = [];
        this.equipment = {
            // Оружие и обвесы
            weapon: null,
            weapon_barrel: null,
            weapon_sight: null,
            weapon_stock: null,
            // Одежда
            helmet: null,
            torso: null,
            vest: null,
            gloves: null,
            pants: null,
            boots: null,
            jacket: null,
            // Аксессуары
            backpack: null,
            pouches: null,
            radio: null,
            accessory1: null,
            accessory2: null
        };
        
        // Инициализируем слоты
        for (let i = 0; i < size; i++) {
            this.slots.push(new InventorySlot(i));
        }
    }

    // Добавить предмет в инвентарь
    addItem(item, quantity = 1) {
        let remaining = quantity;
        if (remaining <= 0) return true;

        // Сначала добавляем к существующим стакам
        for (let slot of this.slots) {
            if (remaining <= 0) break;
            if (!slot.isEmpty() && slot.item.id === item.id && slot.item.stackable) {
                const added = slot.addItem(item, remaining);
                remaining -= added;
            }
        }

        // Затем ищем пустые слоты
        for (let slot of this.slots) {
            if (remaining <= 0) break;
            if (slot.isEmpty()) {
                const added = slot.addItem(item, remaining);
                remaining -= added;
            }
        }

        return remaining <= 0;
    }

    // Удалить предмет из инвентаря
    removeItem(itemId, quantity = 1) {
        let remaining = quantity;
        
        for (let slot of this.slots) {
            if (!slot.isEmpty() && slot.item.id === itemId) {
                const removed = slot.removeItem(remaining);
                remaining -= removed;
                if (remaining <= 0) return true;
            }
        }
        
        return remaining <= 0;
    }

    // Получить количество предметов
    getItemCount(itemId) {
        let count = 0;
        for (let slot of this.slots) {
            if (!slot.isEmpty() && slot.item.id === itemId) {
                count += slot.quantity;
            }
        }
        return count;
    }

    // Проверить, есть ли предмет
    hasItem(itemId, quantity = 1) {
        return this.getItemCount(itemId) >= quantity;
    }

    // Экипировать предмет
    equipItem(slotIndex) {
        const slot = this.slots[slotIndex];
        if (slot.isEmpty() || !slot.item.isEquippable()) return false;

        const equipSlot = slot.item.getEquipSlot();
        if (!equipSlot) return false;

        // Для аксессуаров попробуем accessory1 -> accessory2
        let finalEquipSlot = equipSlot;
        if (equipSlot === 'accessory1' && this.equipment['accessory1']) {
            finalEquipSlot = this.equipment['accessory2'] ? null : 'accessory2';
        }
        if (!finalEquipSlot) return false;

        // Снимаем текущую экипировку в целевом слоте (если есть место в инвентаре)
        if (this.equipment[finalEquipSlot]) {
            const prevItem = this.equipment[finalEquipSlot];
            if (!this.addItem(prevItem, 1)) {
                return false; // нет места вернуть старый предмет
            }
            this.equipment[finalEquipSlot] = null;
        }

        // Экипируем новый предмет
        this.equipment[finalEquipSlot] = slot.item;
        slot.removeItem(1);
        
        this.updateEquipmentDisplay();
        return true;
    }

    // Снять экипировку
    unequipItem(equipSlot) {
        const item = this.equipment[equipSlot];
        if (!item) return false;

        // Пытаемся добавить в инвентарь
        if (this.addItem(item, 1)) {
            this.equipment[equipSlot] = null;
            this.updateEquipmentDisplay();
            return true;
        }
        
        return false; // Инвентарь полный
    }

    // Обновить отображение экипировки
    updateEquipmentDisplay() {
        // Здесь будет логика обновления UI экипировки
        console.log('Equipment updated:', this.equipment);
    }

    // Получить статистики от экипировки
    getEquipmentStats() {
        const stats = {
            damage: 0,
            protection: 0,
            radProtection: 0,
            inventorySlots: 0
        };

        for (let item of Object.values(this.equipment)) {
            if (item && item.stats) {
                for (let [stat, value] of Object.entries(item.stats)) {
                    if (stats.hasOwnProperty(stat)) {
                        stats[stat] += value;
                    }
                }
            }
        }

        return stats;
    }

    // Сохранить инвентарь
    save() {
        const data = {
            slots: this.slots.map(slot => ({
                itemId: slot.item ? slot.item.id : null,
                quantity: slot.quantity
            })),
            equipment: {}
        };

        for (let [slot, item] of Object.entries(this.equipment)) {
            data.equipment[slot] = item ? item.id : null;
        }

        return data;
    }

    // Загрузить инвентарь
    load(data, itemManager) {
        // Очищаем текущий инвентарь
        this.slots.forEach(slot => slot.clear());
        this.equipment = {
            // Оружие и обвесы
            weapon: null,
            weapon_barrel: null,
            weapon_sight: null,
            weapon_stock: null,
            // Одежда
            helmet: null,
            torso: null,
            vest: null,
            gloves: null,
            pants: null,
            boots: null,
            jacket: null,
            // Аксессуары
            backpack: null,
            pouches: null,
            radio: null,
            accessory1: null,
            accessory2: null
        };

        // Загружаем слоты
        if (data.slots) {
            data.slots.forEach((slotData, index) => {
                if (slotData.itemId && this.slots[index]) {
                    const item = itemManager.createItem(slotData.itemId);
                    if (item) {
                        this.slots[index].addItem(item, slotData.quantity);
                    }
                }
            });
        }

        // Загружаем экипировку
        if (data.equipment) {
            for (let [slot, itemId] of Object.entries(data.equipment)) {
                if (itemId && this.equipment.hasOwnProperty(slot)) {
                    const item = itemManager.createItem(itemId);
                    if (item) {
                        this.equipment[slot] = item;
                    }
                }
            }
        }

        this.updateEquipmentDisplay();
    }
}

// Экспорт для использования в других файлах
window.InventorySystem = {
    InventorySlot,
    Inventory
};
