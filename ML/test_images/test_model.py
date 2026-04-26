import tensorflow as tf
import numpy as np
from PIL import Image
import json

# load model
model = tf.keras.models.load_model("saved_model/model.keras")

# load classes
with open("saved_model/classes.json") as f:
    class_map = json.load(f)

idx_to_class = {v: k for k, v in class_map.items()}

def predict_image(path):
    img = Image.open(path).resize((224, 224))
    img = np.array(img) / 255.0
    img = np.expand_dims(img, axis=0)

    pred = model.predict(img)
    idx = int(np.argmax(pred))

    print("Prediction:", idx_to_class[idx])
    print("Confidence:", float(np.max(pred)))

# test
predict_image("test_images/test1.jpg")