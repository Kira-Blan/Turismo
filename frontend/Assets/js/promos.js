const promotionsContainer = document.getElementById("container_promos");

if (promotionsContainer) {
    fetch("./Assets/data/informacion_turistica.json")
        .then((response) => {
            if (!response.ok) {
                throw new Error(`Error HTTP ${response.status}`);
            }
            return response.json();
        })
        .then((information) => {
            if (!Array.isArray(information.promociones)) {
                throw new Error("El archivo de información no contiene promociones válidas.");
            }

            const promotions = document.createDocumentFragment();

            for (const promotion of information.promociones) {
                const link = document.createElement("a");
                link.className = "a_promo";
                link.href = "contactanos.html";

                const card = document.createElement("div");
                card.className = "card_promo";

                const image = document.createElement("img");
                image.src = promotion.img;
                image.alt = "";
                image.className = "img";
                card.append(image);

                const details = [
                    ["lugar", promotion.lugar],
                    ["estadia", promotion.estadia],
                    ["traslado", promotion.traslado],
                    ["pension", promotion.pension],
                    ["precio", `${promotion.moneda} ${promotion.precio}`]
                ];

                for (const [className, text] of details) {
                    const paragraph = document.createElement("p");
                    paragraph.className = className;
                    paragraph.textContent = text;
                    card.append(paragraph);
                }

                link.append(card);
                promotions.append(link);
            }

            promotionsContainer.replaceChildren(promotions);
        })
        .catch((error) => {
            console.error("No se pudieron cargar las promociones.", error);
            promotionsContainer.textContent = "No se pudieron cargar las promociones.";
        });
}

const arrow = document.querySelector(".arrow");
const promotionsSection = document.querySelector(".promociones");

if (arrow && promotionsSection) {
    const updateArrowVisibility = () => {
        const promotionsTop = promotionsSection.getBoundingClientRect().top + window.scrollY;
        const reachedPromotions = window.scrollY + window.innerHeight >= promotionsTop;
        arrow.classList.toggle("is-visible", reachedPromotions);
    };

    window.addEventListener("scroll", updateArrowVisibility, { passive: true });
    window.addEventListener("resize", updateArrowVisibility);
    updateArrowVisibility();
}