/**
 * The words the generator makes a phrase of: 1024 short ones, so each word is worth 10 bits. A real app brings a
 * longer list, such as the 7776 words of the EFF: then five words do what six do here.
 */
export const WORDS: readonly string[] = `
able acid acorn acre adapt admit agent agree ahead alarm alert alive alley allow alone amber anchor angle animal ankle apron arch arena aroma arrow artist aspen atlas attic autumn
avenue awake award axis bacon badge bagel baker balcony ball ballad balsa bamboo banana banjo bank banner barber barley barrel basket batch bath beach bead beam bean bear beard
beaver beet bell belt bench bike birch bird biscuit bison blade blanket blaze blend block bloom blouse blue board body bone bonus boot border bottle boulder bounce bowl brain bread
breeze bridge brief bright bring broad broom brother brown brush bubble bucket buckle bundle burst bush butter buzz cable cactus cage calf camel camera candle candy canoe canvas
canyon cape caramel card cargo carol carpet carrot carry cart castle casual catalog cattle cave ceiling celery cellar cello cement cereal chain chair chalk champion chapel chapter
charm chart chase cheese cherry chess chest chicken chimney chin choice choir cider cinema cinnamon circle circus city clam clap clarinet clean clever cliff climb clock closet
cloth cloud clover clown club coach coast coat cobalt cobble cocoa coconut coil cold collar color comet comfort comic compass cone cookie cool copper coral cork corn cotton couch
coyote cradle crane crate crayon cream crew cricket crisp crop cross crowd crust cube cuckoo curious curl curtain curve cushion custard cycle cymbal dahlia daily dairy daisy dance
dark dash dawn deck deep deer delta denim depot desert detail dial diary dice direct ditch dive dock doctor dolphin domino donkey door dough dove down dragon drain drama draw
drawer dream dress drift drill drink drive drop drum duck dune dusk dust duty eager eagle early earth easel east easy echo edge elbow electric elegant elephant elevator ember empty
enjoy envelope equal eraser errand evening event exact exit expert extra fabric factory fair falcon family farm fast fence fennel fern field film final finch finger finish firm
flag flame flash flat flavor fleet flint float flock flood floor flour flower flute foam focus folder folk forest forget fork fort fossil fountain frame fresh fridge friend fringe
frog front frost fudge full funnel funny garage garden garlic garnet gate gazelle gentle geyser giant gift ginger glacier glad glass glide globe glove goat gold gorilla grain grand
grape grass gravy green grid grill guard guess guest guitar gulf gull gust habit hair hall hammer hamster hand happy harp harvest hawk hazel head heart heat hedge helmet help herb
heron hidden hippo hobby hockey hold hollow holly honey hook horn host hour human humble igloo inch indigo inlet insect inside iris island item ivory jacket jade jasmine jeans
jelly jewel jigsaw join joke jolly jump jungle juniper kangaroo karate kayak keen kernel kick kind king kitchen kite kitten knee knob knot koala label lace ladder lake lamb lamp
land lane lantern last late laugh laundry lawn layer lazy leaf learn leather ledge left legend lend leopard lesson letter level lever library life lift lilac lime limit linen lion
listen little lively lizard llama loaf lobby lobster local lotus loud lounge loyal lucky luggage lunar lunch lynx magnet magpie mail major mango manor maple marble march marina
market marmot marsh mask match medal melody mentor menu merry metal meteor middle mile milk mill mineral minnow mint minute mirror misty mitten mixer model modern moment monkey
moon moose morning mosaic moss motor mountain mouse mouth move much muffin museum music myth nail name napkin native nature navy neat needle neighbor nephew nest news nickel night
nine noble noodle north nose note nurse nutmeg oasis ocean october office olive omelet onion opera orange orbit orchard orchid order osprey ostrich otter outdoor oval oven over
oyster pack paddle page palace palm panda panel pansy panther paper parcel party pass pasta paste pastel patch path patient patrol pattern pause peach peacock peak pebble pedal
pelican penguin people pepper perch perfect phone photo piano picnic picture pillow pine pink pioneer pipe pizza place plain planet plank plant plate play plaza plenty poem pole
polite pony pool popcorn poppy porch port post potato pottery pretty prize public puddle puffin puppet purple purse push puzzle pyramid quail quarry quest quick quill quite rabbit
raccoon race radio radish raft rain rainbow raisin rally ranch range rapid read ready real recipe reef region relax relay rent repair ribbon rice rich ridge ring roast robin robot
rock rocket roll room root rose rough round route royal ruby rural rustic saddle safari safe sail salt sand sandal sapphire sauce saucer scarf scene science scissors scooter scout
script seal season seat seed sense sentence seven shade shadow shallow shape share shark sharp shawl sheep shelf shell shelter sherbet shine ship shirt shoe shop shore short shout
shovel shrimp side signal silent silk singer siren size skate skirt slate sled sleep sleeve slice slide slipper small smart smile smooth snail snow sofa soft solo song soon sound
soup sparrow speak speed spell spice spin spinach splash sponge spoon sport spot spring sprout spruce square squirrel stack stadium stair stand star start station statue steam step
stereo stew stone stool stop store stork storm story stove straw stream street stripe studio sturdy sugar summit sunny supper surprise swan sweater sweet swift swim swing switch
symbol syrup system table tablet tailor talk tall tango tank tape tapestry target task taste teach team tell temple tennis tent term test thank theater theory thick thimble thin
think third thread three thunder ticket tide tiger tile timber time tiny title toast today toffee tomato tone tool tooth torch tortoise total toucan tour tower town track tray
treasure tree trend trip trophy tropic trout truck trumpet trunk trust tuba tuna tundra tunnel turkey turnip turtle twelve twice twig twin umbrella uncle unicorn union unit upper
urban useful usual vacuum valley vanilla vase velvet vendor venture verse vessel video village vine vinegar vintage violet visit vivid volcano volley voyage waffle wagon waist walk
wall wallet walnut waltz warm wash water weather wedge well west wheel whisk whistle white whole wide wild willow window wine wing winter wire wise wolf wonder wool word world worm
wrap wreath wren write yacht yard yarn year yellow yogurt zebra zero zipper zone zoom
`.trim().split(/\s+/);
