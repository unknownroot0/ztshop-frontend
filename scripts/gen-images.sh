#!/bin/bash
# Generate premium campaign imagery for ZERO TWO SHOP
gen() {
  z-ai image -p "$2" -o "/home/z/my-project/zerotwo-shop/public/img/$1" -s "$3" && echo "OK $1" || echo "FAIL $1"
}

gen hero.jpg "Dramatic cinematic sports campaign photograph, professional football player in plain unbranded deep red and black jersey mid-sprint inside a dark stadium at night, volumetric stadium floodlights and smoke, strong rim lighting, dark charcoal background with red glow, premium Nike advertisement style, dynamic motion, photorealistic, high contrast, no logos, no text, no watermarks" 1440x720

gen cricket.jpg "Dramatic cinematic cricket campaign photograph, professional cricket batsman in plain unbranded dark green and red kit playing a powerful shot at night stadium, floodlight flares, confetti atmosphere, dark moody background, premium sportswear advertisement style, photorealistic, high contrast, no logos, no text" 1344x768

gen retro.jpg "Vintage retro football aesthetic photograph, classic plain unbranded striped jersey hanging in an old locker room, warm nostalgic film grain, soft window light, 1990s film photography look, muted colors with red accent, premium editorial style, photorealistic, no logos, no text" 1344x768

gen custom.jpg "Close-up photograph of a heat press machine applying a player name and number onto the back of a plain unbranded white football jersey in a modern printing workshop, shallow depth of field, dramatic red and dark lighting, premium sportswear customization atmosphere, photorealistic, no brand logos" 1344x768

gen tile-clubs.jpg "Premium product photograph of three plain unbranded football club jerseys neatly folded flat lay on dark charcoal concrete surface, dramatic overhead studio lighting with red rim light, stripes and solid color kits, moody premium sportswear e-commerce photography, photorealistic, no logos, no text" 864x1152

gen tile-national.jpg "Premium product photograph of plain unbranded national football team jerseys hanging on dark wall, dramatic spotlight, sky blue striped and yellow and navy kits, moody premium sportswear photography, photorealistic, no logos, no text" 864x1152

gen accessories.jpg "Premium product photograph of football equipment flat lay on black stone surface, plain unbranded white football, black and red football boots, goalkeeper gloves and cap, dramatic studio lighting with red accent glow, dark premium e-commerce photography, photorealistic, no logos, no text" 1344x768

gen story.jpg "Atmospheric photograph of a passionate football supporter from behind wearing plain unbranded red jersey with scarf raised, crowded floodlit stadium at night, cinematic depth, dark tones with red flare, premium brand campaign style, photorealistic, no logos, no text" 1344x768

echo "ALL DONE"
