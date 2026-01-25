// Механика инвентаря - система выбора и размещения предметов (адаптировано под мобильные тапы)

class InventoryMechanics {
    constructor(inventory, itemManager) {
        this.inventory = inventory;
        this.itemManager = itemManager;
        
        // Состояние выбора предмета
        this.selectedItem = null;
        this.selectedSlot = null;
        this.selectedQuantity = 0;
        this.isSelecting = false;
        
        // Callback для обновления UI
        this.onInventoryChange = null;
        
        // Ссылка на показатели игрока
        this.playerStats = null;
    }

    // Установить ссылку на показатели игрока
    setPlayerStats(playerStats) {
        this.playerStats = playerStats;
    }

    // Установить callback для обновления UI
    setInventoryChangeCallback(callback) {
        this.onInventoryChange = callback;
    }

    // Выбрать предмет из слота
    selectItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        
        if (slot.isEmpty()) {
            // Если слот пустой и у нас уже выбран предмет, размещаем его
            if (this.selectedItem) {
                this.placeItem(slotIndex);
            }
            return;
        }

        // Если уже выбран предмет, сначала размещаем его
        if (this.selectedItem) {
            this.placeItem(slotIndex);
            return;
        }

        // Выбираем новый предмет: забираем весь стак
        this.selectedItem = slot.item;
        this.selectedSlot = slotIndex;
        this.selectedQuantity = slot.quantity;
        this.isSelecting = true;
        slot.clear();

        console.log(`Selected: ${this.selectedItem.name} from slot ${slotIndex}`);
        
        // Уведомляем UI об изменении
        if (this.onInventoryChange) {
            this.onInventoryChange('select', slotIndex, this.selectedItem);
        }
    }

    // Разместить выбранный предмет в слот
    placeItem(targetSlotIndex) {
        if (!this.selectedItem) return;

        const targetSlot = this.inventory.slots[targetSlotIndex];
        const originalSlot = this.inventory.slots[this.selectedSlot];

        // Если размещаем в тот же слот — вернуть весь выбранный стак
        if (targetSlotIndex === this.selectedSlot) {
            originalSlot.addItem(this.selectedItem, this.selectedQuantity);
            this.clearSelection();
            return;
        }

        // Пустой слот — пытаемся положить максимум
        if (targetSlot.isEmpty()) {
            const added = targetSlot.addItem(this.selectedItem, this.selectedQuantity);
            this.selectedQuantity -= added;
            if (this.selectedQuantity <= 0) {
                this.clearSelection();
            }
            return;
        }

        // Тот же предмет — объединяем по правилам стака
        if (targetSlot.item.id === this.selectedItem.id && this.selectedItem.stackable) {
            const added = targetSlot.addItem(this.selectedItem, this.selectedQuantity);
            this.selectedQuantity -= added;
            if (this.selectedQuantity <= 0) {
                this.clearSelection();
            }
            return;
        }

        // Иной предмет — если исходный слот пуст (перенос полного стака) — обменять местами
        if (originalSlot.isEmpty()) {
            const targetItem = targetSlot.item;
            const targetQty = targetSlot.quantity;

            // Освобождаем целевой слот и кладем в исходный предмет из целевого
            targetSlot.clear();
            originalSlot.addItem(targetItem, targetQty);

            // Кладем выбранный стак в целевой
            targetSlot.addItem(this.selectedItem, this.selectedQuantity);
            this.clearSelection();
            return;
        }

        // Иной предмет и исходный слот не пуст — отменяем перенос и возвращаем стак в исходный слот
        originalSlot.addItem(this.selectedItem, this.selectedQuantity);
        this.clearSelection();
    }

    // Взять 1 предмет из слота (двойной тап)
    selectOne(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (slot.isEmpty()) return false;
        // Если уже что-то держим в руке — игнорируем, это задача placeOne
        if (this.selectedItem) return false;

        this.selectedItem = slot.item;
        this.selectedSlot = slotIndex;
        this.selectedQuantity = 1;
        this.isSelecting = true;
        slot.removeItem(1);

        if (this.onInventoryChange) {
            this.onInventoryChange('select_one', slotIndex, this.selectedItem);
        }
        return true;
    }

    // Положить 1 предмет в цель (двойной тап)
    placeOne(targetSlotIndex) {
        if (!this.selectedItem || this.selectedQuantity <= 0) return false;

        const targetSlot = this.inventory.slots[targetSlotIndex];

        // Пытаемся положить 1
        let added = 0;
        if (targetSlot.isEmpty()) {
            added = targetSlot.addItem(this.selectedItem, 1);
        } else if (targetSlot.item.id === this.selectedItem.id && this.selectedItem.stackable) {
            added = targetSlot.addItem(this.selectedItem, 1);
        } else if (targetSlotIndex === this.selectedSlot) {
            // Разрешаем вернуть 1 в исходный слот даже если там иной предмет — но это невалидно, поэтому запретим
            // Пользователь может тапнуть исходный слот одиночным тапом для полного возврата
            added = 0;
        }

        if (added > 0) {
            this.selectedQuantity -= 1;
            if (this.selectedQuantity <= 0) {
                this.clearSelection();
            } else if (this.onInventoryChange) {
                this.onInventoryChange('place_one', targetSlotIndex, this.selectedItem);
            }
            return true;
        }
        return false;
    }

    // Очистить выбор предмета
    clearSelection() {
        this.selectedItem = null;
        this.selectedSlot = null;
        this.selectedQuantity = 0;
        this.isSelecting = false;

        // Уведомляем UI об изменении
        if (this.onInventoryChange) {
            this.onInventoryChange('clear');
        }
    }

    // Экипировать предмет
    equipItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (slot.isEmpty() || !slot.item.isEquippable()) return false;

        const equipSlot = slot.item.getEquipSlot();
        if (!equipSlot) return false;

        // Сохраняем ссылку на предмет до экипировки
        const itemToEquip = slot.item;
        
        // делегируем в Inventory логику выбора accessory1/2
        const success = this.inventory.equipItem(slotIndex);
        if (!success) return false;
        
        console.log(`Equipped: ${itemToEquip.name}`);
        
        // Уведомляем UI об изменении - важно вызвать после успешной экипировки
        if (this.onInventoryChange) {
            this.onInventoryChange('equip', slotIndex, itemToEquip);
        }
        
        return true;
    }

    // Снять экипировку
    unequipItem(equipSlot) {
        const item = this.inventory.equipment[equipSlot];
        if (!item) return false;

        // Пытаемся добавить в инвентарь
        if (this.inventory.addItem(item, 1)) {
            this.inventory.equipment[equipSlot] = null;
            
            console.log(`Unequipped: ${item.name}`);
            
            // Уведомляем UI об изменении
            if (this.onInventoryChange) {
                this.onInventoryChange('unequip', equipSlot, item);
            }
            
            return true;
        }
        
        return false; // Инвентарь полный
    }

    // Использовать предмет
    useItem(slotIndex) {
        const slot = this.inventory.slots[slotIndex];
        if (slot.isEmpty()) return false;

        const item = slot.item;
        
        if (item.type === 'consumable') {
            // Используем расходник - передаем playerStats для применения эффектов
            if (item.use(this.playerStats)) {
                slot.removeItem(1);
                
                console.log(`Used: ${item.name}`);
                
                // Уведомляем UI об изменении (включая обновление health bars)
                if (this.onInventoryChange) {
                    this.onInventoryChange('use', slotIndex, item);
                }
                
                return true;
            }
        } else if (item.isEquippable()) {
            // Экипируем предмет
            return this.equipItem(slotIndex);
        }
        
        return false;
    }

    // Получить информацию о выбранном предмете
    getSelectedItemInfo() {
        if (!this.selectedItem) return null;
        
        return {
            item: this.selectedItem,
            slot: this.selectedSlot,
            isSelecting: this.isSelecting
        };
    }

    // Проверить, выбран ли предмет
    hasSelectedItem() {
        return this.selectedItem !== null;
    }

    // Получить статистики от экипировки
    getEquipmentStats() {
        return this.inventory.getEquipmentStats();
    }

    // Добавить предмет в инвентарь
    addItemToInventory(itemId, quantity = 1) {
        const item = this.itemManager.createItem(itemId);
        if (item) {
            const success = this.inventory.addItem(item, quantity);
            
            if (success && this.onInventoryChange) {
                this.onInventoryChange('add', null, item);
            }
            
            return success;
        }
        return false;
    }

    // Удалить предмет из инвентаря
    removeItemFromInventory(itemId, quantity = 1) {
        const success = this.inventory.removeItem(itemId, quantity);
        
        if (success && this.onInventoryChange) {
            this.onInventoryChange('remove', null, { id: itemId, quantity });
        }
        
        return success;
    }
}

// Экспорт для использования в других файлах
window.InventoryMechanics = InventoryMechanics;
