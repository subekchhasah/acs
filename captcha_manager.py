import random

ANIMAL_POOL = ["🐶", "🐱", "🐸", "🐼", "🦊", "🐯", "🐨", "🐻", "🐭", "🦁", "🐮", "🐷", "🐙", "🦋", "🐬"]
ANIMAL_NAMES = {
    "🐶": "DOG",
    "🐱": "CAT",
    "🐸": "FROG",
    "🐼": "PANDA",
    "🦊": "FOX",
    "🐯": "TIGER",
    "🐨": "KOALA",
    "🐻": "BEAR",
    "🐭": "MOUSE",
    "🦁": "LION",
    "🐮": "COW",
    "🐷": "PIG",
    "🐙": "OCTOPUS",
    "🦋": "BUTTERFLY",
    "🐬": "DOLPHIN"
}

def generate_captcha():
    target_animal = random.choice(ANIMAL_POOL)
    target_count = random.randint(2, 4)
    
    grid = [target_animal] * target_count
    
    other_animals = [a for a in ANIMAL_POOL if a != target_animal]
    while len(grid) < 9:
        grid.append(random.choice(other_animals))
        
    random.shuffle(grid)
    
    # Correct indices (0-8)
    correct_indices = [i for i, animal in enumerate(grid) if animal == target_animal]
    
    return {
        "grid": grid,
        "target_animal": target_animal,
        "target_name": ANIMAL_NAMES[target_animal],
        "correct_indices": correct_indices
    }
