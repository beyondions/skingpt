import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
import numpy as np
from sklearn.utils.class_weight import compute_class_weight
import json
import os
import random
from datetime import datetime


# CONFIG

IMG_SIZE = 224
BATCH_SIZE = 16
EPOCHS_PHASE1 = 5
EPOCHS_PHASE2 = 10
SEED = 42

tf.random.set_seed(SEED)
np.random.seed(SEED)
random.seed(SEED)


# PATHS

BASE_DIR = os.path.dirname(__file__)
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
SHARED_MODEL_DIR = os.path.join(BASE_DIR, "..", "shared", "models")

os.makedirs(SHARED_MODEL_DIR, exist_ok=True)


# DATA

train_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input,
    validation_split=0.2,
    rotation_range=15,
    zoom_range=0.15,
    horizontal_flip=True
)

val_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input,
    validation_split=0.2
)

train_data = train_datagen.flow_from_directory(
    DATASET_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='training',
    seed=SEED
)

val_data = val_datagen.flow_from_directory(
    DATASET_DIR,
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='validation',
    seed=SEED
)


# CLASS MAP

class_indices = train_data.class_indices

with open(os.path.join(SHARED_MODEL_DIR, "classes.json"), "w") as f:
    json.dump(class_indices, f)

print("Class Mapping:", class_indices)


# MODEL

base_model = tf.keras.applications.MobileNetV2(
    input_shape=(IMG_SIZE, IMG_SIZE, 3),
    include_top=False,
    weights='imagenet'
)

base_model.trainable = False

model = tf.keras.Sequential([
    base_model,
    tf.keras.layers.GlobalAveragePooling2D(),
    tf.keras.layers.BatchNormalization(),
    tf.keras.layers.Dense(128, activation='relu'),
    tf.keras.layers.Dropout(0.5),
    tf.keras.layers.Dense(len(class_indices), activation='softmax')
])


# COMPILE

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.1),
    metrics=['accuracy']
)


# CLASS WEIGHTS

classes = train_data.classes

class_weights = compute_class_weight(
    class_weight='balanced',
    classes=np.unique(classes),
    y=classes
)

class_weights = dict(enumerate(class_weights))


# CALLBACKS

BEST_MODEL_PATH = os.path.join(SHARED_MODEL_DIR, "best_model.keras")

callbacks = [
    tf.keras.callbacks.EarlyStopping(
        monitor='val_loss',
        patience=3,
        restore_best_weights=True
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.3,
        patience=2,
        min_lr=1e-6
    ),
    tf.keras.callbacks.ModelCheckpoint(
        BEST_MODEL_PATH,
        monitor='val_loss',
        save_best_only=True
    )
]


# PHASE 1

model.fit(
    train_data,
    validation_data=val_data,
    epochs=EPOCHS_PHASE1,
    class_weight=class_weights,
    callbacks=callbacks
)


# PHASE 2 (FINE-TUNE)

base_model.trainable = True

for layer in base_model.layers[:-50]:
    layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.1),
    metrics=['accuracy']
)

model.fit(
    train_data,
    validation_data=val_data,
    epochs=EPOCHS_PHASE2,
    class_weight=class_weights,
    callbacks=callbacks
)


# SAVE FINAL MODEL

model.load_weights(BEST_MODEL_PATH)

version = datetime.now().strftime("%Y%m%d_%H%M%S")
model_path = os.path.join(SHARED_MODEL_DIR, f"model_{version}.keras")

model.save(model_path)

with open(os.path.join(SHARED_MODEL_DIR, "latest_model.txt"), "w") as f:
    f.write(os.path.abspath(model_path))

print(f"✅ Saved model: {model_path}")
print("✅ Training Complete")