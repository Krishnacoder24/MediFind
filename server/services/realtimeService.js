import Inventory from "../models/inventoryModel.js";

// @desc Subscribe to real-time MongoDB Change Stream on the Inventory collection
export const startInventoryWatcher = () => {
    const changeStream = Inventory.watch([], { fullDocument: "updateLookup" });

    changeStream.on("change", (change) => {
        console.log("📡 [Inventory Real-Time Event]:", change.operationType);

        if (change.fullDocument) {
            console.log({
                pharmacy_id: change.fullDocument.pharmacy_id,
                medicine_id: change.fullDocument.medicine_id,
                quantity_in_stock: change.fullDocument.quantity_in_stock,
                is_available: change.fullDocument.is_available,
                updatedAt: change.fullDocument.updatedAt
            });
        }
    });

    changeStream.on("error", (err) => {
        console.error("Inventory Change Stream error:", err.message);
    });

    console.log("👀 Listening for real-time Inventory changes...");
    return changeStream;
};