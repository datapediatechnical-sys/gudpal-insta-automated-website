from config.settings import PROJECT_SETTINGS
from config.categories import GUDPALS_CATEGORIES

print("Project:", PROJECT_SETTINGS["project_name"])
print("Region:", PROJECT_SETTINGS["geography"]["region"])
print("Cities:", PROJECT_SETTINGS["geography"]["cities"])
print("Minimum age:", PROJECT_SETTINGS["audience"]["minimum_age"])
print("Enabled source:", [
    name
    for name, config in PROJECT_SETTINGS["sources"].items()
    if config.get("enabled")
])
print("Gudpals categories:", GUDPALS_CATEGORIES)
print("Delhi2go source categories:", PROJECT_SETTINGS["sources"]["delhi2go"]["categories"])