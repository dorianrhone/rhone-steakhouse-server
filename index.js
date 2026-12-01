const express = require('express');
const cors = require('cors');
const multer = require('multer');
const Joi = require('joi');
const mongoose = require('mongoose');
require("dotenv").config();
const app = express();
app.use(express.static('public'));
app.use(express.json());
app.use(cors());

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/images/");
},
  filename: function (req, file, cb) {
    cb(null, file.originalname);
}
});

const upload = multer({ storage: storage });

mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("Connected to MongoDB");
    })
    .catch((error) => {
        console.error("Error connecting to MongoDB:", error);
    });

const menuItemSchema = new mongoose.Schema({
    name: String,
    category: String,
    description: String,
    price: Number,
    img_name: String
});

const Item = mongoose.model("Item", menuItemSchema);

app.get('/api/menu', async (req, res) => {
    const menuItems = await Item.find();
    res.json(menuItems);
});

app.get('/api/menu/:id', async (req, res) => {
    const menuItems = await Item.findById(req.params.id);
    res.json(menuItems);
});

app.post("/api/menu", upload.single('img'), async (req, res) => {
    const result = validateMenuItem(req.body);

    if (result.error) {
        console.log("error in validation");
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const menuItem = new Item({
        name:req.body.name,
        category:req.body.category,
        description:req.body.description,
        price:req.body.price,
    });
    
    if(req.file) {
        menuItem.img_name = req.file.filename;
    }

    const newMenuItem = await menuItem.save();

    res.status(200).send(newMenuItem);
});

app.put("/api/menu/:id", upload.single('img'), async (req, res) => {

    const result = validateMenuItem(req.body);

    if(result.error) {
        console.log("error in validation");
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const fieldsToUpdate = {
        name : req.body.name,
        category : req.body.category,
        description : req.body.description,
        price : req.body.price
    };

    if(req.file) {
        fieldsToUpdate.img_name = req.file.filename;
    }

    const success = await Item.updateOne({_id: req.params.id}, fieldsToUpdate);

    if (!success) {
        res.status(404).send("Menu item not found");
        return;
    }

    const menuItem = await Item.findById(req.params.id);
    res.status(200).send(menuItem);
});



app.delete("/api/menu/:id", async (req, res) => {
    
    const menuItem = await Item.findByIdAndDelete(req.params.id);

    if (!menuItem) {
        res.status(404).send("Menu item not found");
        return;
    }
    
    res.status(200).send(menuItem);
});

const validateMenuItem = (item) => {
    const schema = Joi.object({
        _id: Joi.allow(""),
        name: Joi.string().min(3).required(),
        category: Joi.string().required(),
        description: Joi.string().min(10).required(),
        price: Joi.number().min(0).required(),
        img_name: Joi.allow("")
    });
    return schema.validate(item);
}

app.listen(3001, () => {
  console.log('Server is up and running');
});