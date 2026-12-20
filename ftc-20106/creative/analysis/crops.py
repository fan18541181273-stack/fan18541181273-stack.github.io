from PIL import Image
im=Image.open('creative/media/robot-top.jpg')
# panel right upper area
im.crop((950,150,1500,800)).resize((1100,1300)).save('creative/analysis/crop_panel.jpg',quality=95)
im2=Image.open('creative/media/robot-front-top.jpg')
im2.crop((650,450,1350,800)).resize((1400,700)).save('creative/analysis/crop_intake.jpg',quality=95)
im3=Image.open('creative/media/robot-rear-gears.jpg')
im3.crop((500,350,1150,900)).resize((1300,1100)).save('creative/analysis/crop_gears.jpg',quality=95)
