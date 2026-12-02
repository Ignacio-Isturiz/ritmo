from typing import Literal

from pydantic import BaseModel, Field, model_validator


class Mensaje(BaseModel):
    rol: Literal["usuario", "ritmo"]
    texto: str = Field(min_length=1, max_length=20_000)


class PeticionChat(BaseModel):
    rol: Literal["epm", "cliente"]
    hogar: str | None = Field(default=None, pattern=r"^H\d{2}$")
    mensajes: list[Mensaje] = Field(min_length=1, max_length=40)

    @model_validator(mode="after")
    def coherente(self):
        if self.rol == "cliente" and not self.hogar:
            raise ValueError("El rol cliente necesita su hogar")
        if self.mensajes[0].rol != "usuario" or self.mensajes[-1].rol != "usuario":
            raise ValueError("La conversación empieza y termina con el usuario")
        if len(self.mensajes[-1].texto) > 4_000:
            raise ValueError("La pregunta es demasiado larga")
        return self
