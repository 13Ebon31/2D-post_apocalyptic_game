// Система предметов для игры

// Типы редкости предметов
const ItemRarity = {
    COMMON: { name: 'Common', color: '#98a6a6', points: 1 },
    UNCOMMON: { name: 'Uncommon', color: '#7be3c0', points: 2 },
    RARE: { name: 'Rare', color: '#4fd1ff', points: 3 },
    EPIC: { name: 'Epic', color: '#a816eb', points: 4 },
    LEGENDARY: { name: 'Legendary', color: '#ffd24a', points: 5 }
};

// Типы предметов
const ItemType = {
    WEAPON: 'weapon',
    ARMOR: 'armor',
    ACCESSORY: 'accessory',
    CONSUMABLE: 'consumable',
    MATERIAL: 'material'
};

// Подтипы оружия
const WeaponSubType = {
    PISTOL: 'pistol',
    RIFLE: 'rifle',
    SHOTGUN: 'shotgun',
    MELEE: 'melee'
};

// Подтипы брони
const ArmorSubType = {
    HELMET: 'helmet',
    VEST: 'vest',
    GLOVES: 'gloves',
    PANTS: 'pants',
    BOOTS: 'boots',
    JACKET: 'jacket'
};

// Подтипы аксессуаров
const AccessorySubType = {
    RADIO: 'radio',
    POUCH: 'pouch',
    BACKPACK: 'backpack'
};

// Подтипы обвесов оружия (для будущего использования)
const WeaponAttachmentSubType = {
    BARREL: 'barrel',
    SIGHT: 'sight',
    STOCK: 'stock'
};

// Базовый класс предмета
class Item {
    constructor(config) {
        this.id = config.id;
        this.name = config.name;
        this.description = config.description;
        this.type = config.type;
        this.subType = config.subType;
        this.rarity = config.rarity;
        this.icon = config.icon;
        this.stats = config.stats || {};
        this.effects = config.effects || [];
        this.stackable = config.stackable || false;
        this.maxStack = config.maxStack || 1;
        this.durability = config.durability || 100;
        this.maxDurability = config.maxDurability || 100;
        this.tradeable = config.tradeable !== false;
        this.droppable = config.droppable !== false;
    }

    // Получить цвет редкости
    getRarityColor() {
        return ItemRarity[this.rarity].color;
    }

    // Получить название редкости
    getRarityName() {
        return ItemRarity[this.rarity].name;
    }

    // Получить количество точек редкости
    getRarityPoints() {
        return ItemRarity[this.rarity].points;
    }

    // Проверить, можно ли экипировать
    isEquippable() {
        return [ItemType.WEAPON, ItemType.ARMOR, ItemType.ACCESSORY].includes(this.type);
    }

    // Получить слот для экипировки
    getEquipSlot() {
        switch(this.type) {
            case ItemType.WEAPON:
                return 'weapon';
            case ItemType.ARMOR:
                return this.subType; // helmet/vest/gloves/pants/boots/jacket
            case ItemType.ACCESSORY:
                // Определяем слот в зависимости от подтипа
                if (this.subType === AccessorySubType.BACKPACK) {
                    return 'backpack';
                } else if (this.subType === AccessorySubType.RADIO) {
                    return 'radio';
                } else if (this.subType === AccessorySubType.POUCH) {
                    return 'pouches';
                }
                // По умолчанию - accessory1
                return 'accessory1';
            default:
                return null;
        }
    }

    // Использовать предмет
    use(playerStats) {
        if (this.type === ItemType.CONSUMABLE) {
            // Применяем все эффекты предмета
            if (this.effects && this.effects.length > 0) {
                for (let effect of this.effects) {
                    switch(effect.type) {
                        case 'heal':
                            if (playerStats && playerStats.heal) {
                                playerStats.heal(effect.value);
                            }
                            break;
                        case 'hunger':
                            if (playerStats && playerStats.restoreHunger) {
                                playerStats.restoreHunger(effect.value);
                            }
                            break;
                        case 'hydration':
                            if (playerStats && playerStats.restoreHydration) {
                                playerStats.restoreHydration(effect.value);
                            }
                            break;
                        case 'energy':
                            if (playerStats && playerStats.restoreEnergy) {
                                playerStats.restoreEnergy(effect.value);
                            }
                            break;
                    }
                }
            }
            return true;
        }
        return false;
    }

    // Создать копию предмета
    clone() {
        return new Item({
            id: this.id,
            name: this.name,
            description: this.description,
            type: this.type,
            subType: this.subType,
            rarity: this.rarity,
            icon: this.icon,
            stats: { ...this.stats },
            effects: [...this.effects],
            stackable: this.stackable,
            maxStack: this.maxStack,
            durability: this.durability,
            maxDurability: this.maxDurability,
            tradeable: this.tradeable,
            droppable: this.droppable
        });
    }
}

// Менеджер предметов
class ItemManager {
    constructor() {
        this.items = new Map();
        this.loadDefaultItems();
    }

    // Загрузить стандартные предметы
    loadDefaultItems() {
        // Оружие
        this.registerItem(new Item({
            id: 'pistol_1',
            name: 'Makarov PM',
            description: 'Советский пистолет Макарова. Надежное оружие для самообороны.',
            type: ItemType.WEAPON,
            subType: WeaponSubType.PISTOL,
            rarity: 'COMMON',
            icon: '🔫',
            stats: {
                damage: 15,
                accuracy: 75,
                range: 25,
                fireRate: 1.2
            }
        }));

        this.registerItem(new Item({
            id: 'rifle_1',
            name: 'AK-74',
            description: 'Автомат Калашникова. Классическое оружие выживания.',
            type: ItemType.WEAPON,
            subType: WeaponSubType.RIFLE,
            rarity: 'UNCOMMON',
            icon: '🔫',
            stats: {
                damage: 25,
                accuracy: 70,
                range: 40,
                fireRate: 2.5
            }
        }));

        // Броня
        this.registerItem(new Item({
            id: 'helmet_1',
            name: 'Military Helmet',
            description: 'Военный шлем. Защищает голову от осколков.',
            type: ItemType.ARMOR,
            subType: ArmorSubType.HELMET,
            rarity: 'COMMON',
            icon: '🪖',
            stats: {
                protection: 10,
                radProtection: 5
            }
        }));

        this.registerItem(new Item({
            id: 'vest_1',
            name: 'Bulletproof Vest',
            description: 'Бронежилет. Защищает от пуль.',
            type: ItemType.ARMOR,
            subType: ArmorSubType.VEST,
            rarity: 'RARE',
            icon: '🦺',
            stats: {
                protection: 25,
                radProtection: 10
            }
        }));

        // Аксессуары
        this.registerItem(new Item({
            id: 'radio_1',
            name: 'Military Radio',
            description: 'Военная рация. Для связи с другими выжившими.',
            type: ItemType.ACCESSORY,
            subType: AccessorySubType.RADIO,
            rarity: 'UNCOMMON',
            icon: '📻',
            stats: {
                communication: 50
            }
        }));

        this.registerItem(new Item({
            id: 'backpack_1',
            name: 'Tactical Backpack',
            description: 'Тактический рюкзак. Увеличивает вместимость инвентаря.',
            type: ItemType.ACCESSORY,
            subType: AccessorySubType.BACKPACK,
            rarity: 'COMMON',
            icon: '🎒',
            stats: {
                inventorySlots: 10
            }
        }));

        // Расходники
        this.registerItem(new Item({
            id: 'medkit_1',
            name: 'First Aid Kit',
            description: 'Аптечка первой помощи. Восстанавливает здоровье.',
            type: ItemType.CONSUMABLE,
            subType: 'healing',
            rarity: 'COMMON',
            icon: '🏥',
            stackable: true,
            maxStack: 5,
            effects: [
                { type: 'heal', value: 50 }
            ]
        }));

        this.registerItem(new Item({
            id: 'food_1',
            name: 'Canned Food',
            description: 'Консервированная еда. Утоляет голод.',
            type: ItemType.CONSUMABLE,
            subType: 'food',
            rarity: 'COMMON',
            icon: '🥫',
            stackable: true,
            maxStack: 10,
            effects: [
                { type: 'hunger', value: 30 }
            ]
        }));

        this.registerItem(new Item({
            id: 'water_1',
            name: 'Bottle of Water',
            description: 'Бутылка чистой воды. Восстанавливает гидратацию.',
            type: ItemType.CONSUMABLE,
            subType: 'drink',
            rarity: 'COMMON',
            icon: '💧',
            stackable: true,
            maxStack: 10,
            effects: [
                { type: 'hydration', value: 40 }
            ]
        }));
    }

    // Зарегистрировать предмет
    registerItem(item) {
        this.items.set(item.id, item);
    }

    // Получить предмет по ID
    getItem(id) {
        return this.items.get(id);
    }

    // Создать предмет по ID
    createItem(id) {
        const itemTemplate = this.getItem(id);
        if (itemTemplate) {
            return itemTemplate.clone();
        }
        return null;
    }

    // Получить все предметы определенного типа
    getItemsByType(type) {
        return Array.from(this.items.values()).filter(item => item.type === type);
    }

    // Получить все предметы определенной редкости
    getItemsByRarity(rarity) {
        return Array.from(this.items.values()).filter(item => item.rarity === rarity);
    }
}

// Экспорт для использования в других файлах
window.ItemSystem = {
    Item,
    ItemManager,
    ItemRarity,
    ItemType,
    WeaponSubType,
    ArmorSubType,
    AccessorySubType
};
