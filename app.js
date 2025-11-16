// ====================================================
// 1. НАЧАЛЬНЫЕ ДАННЫЕ И НАСТРОЙКИ
// ====================================================

// Базовые данные для иконок (задаем имя и путь к изображению)
const initialData = [
    { id: 1, name: "Активность", image: "icon-activity.png" },
    { id: 2, name: "Погода", image: "icon-weather.png" },
    { id: 3, name: "Музыка", image: "icon-music.png" },
    { id: 4, name: "Календарь", image: "icon-calendar.png" },
    { id: 5, name: "Сон", image: "icon-sleep.png" },
    { id: 6, name: "Кошелек", image: "icon-wallet.png" },
    { id: 7, name: "Карты", image: "icon-maps.png" },
    { id: 8, name: "Настройки", image: "icon-settings.png" },
    { id: 9, name: "Контакты", image: "icon-contacts.png" },
    { id: 10, name: "Тренировка", image: "icon-workout.png" },
];

let appData = initialData.map(d => ({ ...d, radius: 25 })); // Устанавливаем базовый радиус
let activeApp = null; // Текущая активная (увеличенная) иконка
let scaleFactor = 3; // Коэффициент увеличения активной иконки

// Ширина и высота контейнера SVG
const width = document.getElementById('app-grid').clientWidth;
const height = document.getElementById('app-grid').clientHeight;
const svg = d3.select("#app-grid");


// ====================================================
// 2. ФУНКЦИИ РАСЧЕТА И КОМПОНОВКИ (D3.js Layout)
// ====================================================

/**
 * Инициализирует и запускает компоновку "Соты" D3.js.
 */
function initializeHoneycomb() {
    // D3.js - Компоновка сот (Honeycomb/Hexagonal)
    // .size() - определяет область, в которую будут помещены соты.
    // .extent() - то же самое
    // .x/y/radius - указывают, где взять данные для расчета
    const pack = d3.pack()
        .size([width, height])
        .padding(6); // Расстояние между иконками

    const root = d3.hierarchy({ children: appData })
        .sum(d => d.radius * d.radius); // Используем площадь круга для расчета компоновки

    const nodes = pack(root).leaves(); // Получаем конечные узлы с рассчитанными координатами (x, y, r)

    renderApps(nodes);
}


// ====================================================
// 3. ФУНКЦИИ РЕНДЕРИНГА
// ====================================================

/**
 * Рисует иконки приложений и применяет анимацию.
 * @param {Array} nodes - Данные узлов, рассчитанные D3.js.
 */
function renderApps(nodes) {
    // 1. Обновляем/добавляем группы иконок
    const appGroup = svg.selectAll(".app-icon")
        .data(nodes, d => d.data.id);

    // 2. Удаление (Exit)
    appGroup.exit().remove();

    // 3. Добавление новых (Enter)
    const newAppGroup = appGroup.enter()
        .append("g")
        .attr("class", "app-icon")
        .attr("data-id", d => d.data.id)
        .attr("transform", d => `translate(${d.x}, ${d.y})`); // Позиционируем элемент

    // ЗАМЕНИТЕ НА ЭТОТ БЛОК
// Добавляем цветной круг-иконку
newAppGroup.append("circle")
    .attr("r", d => d.r)
    .attr("fill", (d, i) => `hsl(${i * 30}, 80%, 60%)`); // Каждому кругу даем разный, яркий цвет

    
    // Объединяем старые и новые элементы для применения обработчиков
    svg.selectAll(".app-icon").on("click", handleClick);
    
    // Применяем новые позиции к существующим элементам с плавным переходом
    appGroup.transition()
        .duration(400)
        .attr("transform", d => `translate(${d.x}, ${d.y})`);
}


// ====================================================
// 4. ОБРАБОТКА ВЗАИМОДЕЙСТВИЯ (Клик и Масштабирование)
// ====================================================

/**
 * Обрабатывает клик по иконке.
 */
function handleClick(event, d) {
    const clickedId = d.data.id;

    if (activeApp === clickedId) {
        // Если кликнули по активной, возвращаем все в исходное состояние
        activeApp = null;
    } else {
        // Делаем новую иконку активной
        activeApp = clickedId;
    }

    updateScale();
}


/**
 * Обновляет радиусы всех иконок для масштабирования с "органическим" эффектом.
 */
function updateScale() {
    const totalApps = appData.length;
    let newAppData = JSON.parse(JSON.stringify(initialData)); // Глубокая копия базовых данных

    newAppData = newAppData.map(app => {
        let newRadius = 25; // Базовый радиус

        if (activeApp === app.id) {
            // Увеличиваем активный элемент
            newRadius = 25 * scaleFactor; 
        } else if (activeApp !== null) {
            // Уменьшаем неактивные элементы, чтобы освободить место
            newRadius = 25 / (scaleFactor * 0.8);
        }
        
        // Применяем новый радиус
        app.radius = newRadius;
        return app;
    });

    appData = newAppData;

    // Перезапускаем компоновку и рендеринг, чтобы D3.js пересчитал позиции
    initializeHoneycomb();

    // Обновляем класс активной иконки для CSS
    svg.selectAll(".app-icon")
        .classed("is-active", d => d.data.id === activeApp);
}


// ====================================================
// 5. ДОБАВЛЕНИЕ/УДАЛЕНИЕ ИКОНОК (Функционал управления)
// ====================================================

/**
 * Пример функции для динамического добавления новой иконки.
 */
function addApp(name, image) {
    const newId = Math.max(...appData.map(d => d.id)) + 1;
    initialData.push({ id: newId, name: name, image: image });
    appData.push({ id: newId, name: name, image: image, radius: 25 });
    
    activeApp = null; // Сброс активного состояния
    initializeHoneycomb();
}

/**
 * Пример функции для удаления иконки.
 */
function removeApp(id) {
    initialData = initialData.filter(d => d.id !== id);
    appData = appData.filter(d => d.id !== id);
    if (activeApp === id) activeApp = null;
    
    initializeHoneycomb();
}


// ====================================================
// 6. ЗАПУСК ПРИЛОЖЕНИЯ
// ====================================================

document.addEventListener('DOMContentLoaded', () => {
    // Изначальный запуск
    initializeHoneycomb();

    // Слушатель для адаптации при изменении размера окна (на телефоне это происходит редко)
    window.addEventListener('resize', initializeHoneycomb);

    // --- ПРИМЕРЫ УПРАВЛЕНИЯ (можно запустить в консоли) ---
    // setTimeout(() => addApp("Камера", "icon-camera.png"), 3000);
    // setTimeout(() => removeApp(1), 6000); 
});