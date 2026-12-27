import Inventory from "../models/inventoryModel.js";


const sseClients = new Set();

// @desc Subscribe to real-time MongoDB Change Stream on the Inventory collection
export const startInventoryWatcher = () => {
    const changeStream = Inventory.watch([], { fullDocument: "updateLookup" });

    changeStream.on("change", (change) => {
        console.log("📡 [Inventory Real-Time Event]:", change.operationType);

        if (change.fullDocument) {
            const payload = {
                pharmacy_id: change.fullDocument.pharmacy_id?.toString(),
                medicine_id: change.fullDocument.medicine_id?.toString(),
                quantity_in_stock: change.fullDocument.quantity_in_stock,
                low_stock_threshold: change.fullDocument.low_stock_threshold,
                is_available: change.fullDocument.is_available
            };

            console.log(payload);

            // Push live update to all listening browser tabs
            for (const client of sseClients) {
                if (!client.medicineId || client.medicineId === payload.medicine_id) {
                    client.res.write(`data: ${JSON.stringify(payload)}\n\n`);
                }
            }
        }
    });

    changeStream.on("error", (err) => {
        console.error("Inventory Change Stream error:", err.message);
    });

    console.log("👀 Listening for real-time Inventory changes...");
    return changeStream;
};

// Express SSE handler: GET /api/medicines/:id/stream
export const streamMedicineAvailability = (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const client = { res, medicineId: req.params.id };
    sseClients.add(client);

    req.on("close", () => {
        sseClients.delete(client);
    });
};