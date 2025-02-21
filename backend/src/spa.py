from typing import override
from fastapi import HTTPException
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.types import Scope

# ...


class SPAStaticFiles(StaticFiles):
    """
    `StaticFiles` variant specifically for hosting the output of a single page app.

    A [single page application](https://en.wikipedia.org/wiki/Single-page_application) is any web app which handles routing on the frontend.
    """

    @override
    async def get_response(self, path: str, scope: Scope):
        """
        Make the response to the incoming http request
        """
        try:
            return await super().get_response(path, scope)
        except (HTTPException, StarletteHTTPException) as ex:
            if ex.status_code == 404:
                return await super().get_response("index.html", scope)
            else:
                raise ex
